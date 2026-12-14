/**
 * P2 panel rules: RECORD flow (§9.1), step cursor / step recording (§9.2), ERASE (§9.6),
 * SHIFT + GROUP copy / paste / undo / new pattern (§8.3, §9.5), nudge and per-step
 * velocity / length (§9.2), timing correct (§10.4.2).
 *
 * This module only imports *types* from `panel-machine` (which imports it), so there is no
 * runtime import cycle. Pattern edits are effects; `Ep133Unit` applies them to the editor
 * store through `pattern-ops.ts`. Nothing here sends anything to a device.
 *
 * Readings the manual leaves open are marked 推定 (待實機核對) here and in the checklist:
 * - RECORD → −/+ edits the length only until a pad / PLAY is pressed (otherwise −/+ walks
 *   the step cursor, so step recording with a latched RECORD still works).
 * - RECORD armed + pad while stopped writes at the step cursor (audit §3 #11; the mouse
 *   cannot hold RECORD and click a pad, so the arm latch stands in for the hold — 近似).
 * - SHIFT + −/+ moves one bar (keeping the step within the bar, clamped at 1.1.1); holding
 *   it auto-repeats, so "hold SHIFT + − until 1.1.1" (get-started) works literally.
 * - Hold times for ERASE + pad (TRK) / ERASE + GROUP (PTN): 1 s.
 * - SHIFT + C twice = pattern when the second press comes within 1.5 s.
 */
import type { GroupId, PadKey } from "@ep133/core/device";
import type {
  HeldId,
  PanelContext,
  PanelControl,
  PanelEffect,
  PanelEvent,
  PanelResult,
  PanelRule,
  PanelState,
  PanelStatusKey,
  RuleEventType,
} from "./panel-machine";
import { STEPS_PER_BAR, stepDisplay } from "./steps";

export const COUNT_IN_BEATS = 4;
/** 推定: how long ERASE + pad / GROUP must be held before TRK / PTN. */
export const ERASE_HOLD_MS = 1000;
/** 推定: a second SHIFT + C within this window copies the whole pattern. */
export const COPY_DOUBLE_MS = 1500;
export const REPEAT_DELAY_MS = 400;
export const REPEAT_MS = 110;
export const MANUAL_MAX_BARS = 99;

const rule = <T extends RuleEventType>(r: PanelRule<T>): PanelRule => r as unknown as PanelRule;

const screen = (display: string, status: PanelStatusKey, value?: string, holdMs?: number): PanelEffect => ({
  type: "screen",
  display,
  status,
  value,
  holdMs,
});

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const stepsOf = (ctx: PanelContext) => Math.max(1, ctx.steps ?? STEPS_PER_BAR);
const perBar = (ctx: PanelContext) => Math.max(1, ctx.stepsPerBar ?? STEPS_PER_BAR);
const barsOf = (ctx: PanelContext) => Math.max(1, Math.ceil(stepsOf(ctx) / perBar(ctx)));
const maxBarsOf = (ctx: PanelContext) => clamp(ctx.maxBars ?? MANUAL_MAX_BARS, 1, MANUAL_MAX_BARS);
const held = (s: PanelState, c: PanelControl) => s.held[`fn:${c}` as HeldId] !== undefined;
const heldPads = (s: PanelState): PadKey[] =>
  Object.keys(s.held)
    .filter((id) => id.startsWith("pad:"))
    .map((id) => id.slice(4) as PadKey);
const heldGroups = (s: PanelState): GroupId[] =>
  Object.keys(s.held)
    .filter((id) => id.startsWith("group:"))
    .map((id) => id.slice(6) as GroupId);
/** A pad held down whose press started with SHIFT active (latched or held). */
const shiftedPad = (s: PanelState): PadKey | null =>
  heldPads(s).find((p) => s.held[`pad:${p}` as HeldId]?.shifted) ?? null;
const cursorDisplay = (s: PanelState, ctx: PanelContext) => stepDisplay(s.stepCursor, perBar(ctx));
const ms = (ctx: PanelContext) => 60000 / Math.max(1, ctx.bpm);

function recordOff(s: PanelState): PanelState {
  return {
    ...s,
    record: "off",
    countInLeft: 0,
    lengthEdit: false,
    overwrite: false,
    overwritePending: false,
  };
}

// ─── RECORD / PLAY ────────────────────────────────────────────────────────────────────

/** RECORD → PLAY: 4-beat count-in, then record (§9.1). */
function startCountIn(s: PanelState, ctx: PanelContext, restart: boolean): PanelResult {
  return {
    state: { ...s, record: "countIn", countInLeft: COUNT_IN_BEATS - 1, lengthEdit: false },
    effects: [
      { type: "metronomeClick", accent: true, volume: s.metronomeVolume },
      { type: "timer", id: restart ? "countIn:restart" : "countIn", ms: ms(ctx) },
      screen(String(COUNT_IN_BEATS), "countIn", String(COUNT_IN_BEATS), ms(ctx)),
    ],
  };
}

function stopAll(s: PanelState): PanelResult {
  // PLAY while recording: stop and disarm (§9.1).
  const wasRecording = s.record !== "off";
  return {
    state: recordOff(s),
    effects: [
      { type: "cancelTimer", id: "countIn" },
      { type: "transport", action: "stop" },
      ...(wasRecording ? [screen("oFF", "recordStopped", undefined, 900)] : []),
    ],
  };
}

const recordRules: PanelRule[] = [
  rule({
    // RECORD single press acts on release so hold RECORD + PLAY / −/+ / pad stay combos.
    id: "record:click",
    on: "controlUp",
    control: "RECORD",
    click: true,
    run: (s, _ev, ctx) => {
      switch (s.record) {
        case "off":
          if (ctx.playing) {
            // RECORD while playing starts recording straight away (overdub, §9.1).
            return {
              state: { ...s, record: "recording" },
              effects: [screen("rEc", "recording", undefined, 900)],
            };
          }
          return {
            state: { ...s, record: "armed", lengthEdit: true, overwrite: false, overwritePending: false },
            effects: [screen(String(barsOf(ctx)), "recordArmed", String(barsOf(ctx)), 1400)],
          };
        case "countIn":
          return {
            state: recordOff(s),
            effects: [{ type: "cancelTimer", id: "countIn" }, screen("oFF", "recordOff", undefined, 900)],
          };
        default:
          // armed → off; recording → stop recording, playback continues (§9.1).
          return { state: recordOff(s), effects: [screen("oFF", "recordOff", undefined, 900)] };
      }
    },
  }),
  rule({
    id: "play:press",
    on: "controlDown",
    control: "PLAY",
    run: (s, _ev, ctx) => {
      if (ctx.playing || s.record === "countIn") return stopAll(s);
      if (s.record === "armed") return startCountIn(s, ctx, false);
      return { state: s, effects: [{ type: "transport", action: "play" }] };
    },
  }),
  rule({
    // RECORD + PLAY together: record without count-in (§9.1).
    id: "record+play:no-count-in",
    on: "controlDown",
    control: "PLAY",
    held: ["RECORD"],
    run: (s, _ev, ctx) => {
      if (ctx.playing) return stopAll(s);
      return {
        state: { ...s, record: "recording", countInLeft: 0, lengthEdit: false },
        effects: [
          { type: "cancelTimer", id: "countIn" },
          { type: "transport", action: "play" },
          screen("rEc", "recording", undefined, 900),
        ],
      };
    },
  }),
  rule({
    // SHIFT + PLAY: from the start (§8.3.1); RECORD → SHIFT + PLAY: record from the pattern
    // start (§9.1; count-in kept — 推定). 近似: Studio always starts a pattern at its top, so
    // plain PLAY also starts there; SHIFT + PLAY while playing restarts.
    id: "shift+play:from-start",
    on: "controlDown",
    control: "PLAY",
    shift: true,
    run: (s, _ev, ctx) => {
      if (s.record === "armed" && !ctx.playing) return startCountIn(s, ctx, true);
      return {
        state: s,
        effects: [{ type: "transport", action: "restart" }, screen("1.1.1", "playFromStart", undefined, 900)],
      };
    },
  }),

  // ── Pattern length ──
  rule({
    // RECORD → −/+ (§9.1) and hold RECORD + −/+ while playing (live, §9.1).
    id: "record:minusplus:length",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    when: (s) => held(s, "RECORD") || (s.record === "armed" && s.lengthEdit && !s.overwritePending),
    priority: 15,
    run: (s, ev, ctx) => lengthChange(s, ctx, ev.control === "PLUS" ? 1 : -1),
  }),
  rule({
    // RECORD → hold SHIFT + + : duplicate the notes and double the length (§9.1).
    id: "record:shift+plus:duplicate",
    on: "controlDown",
    control: "PLUS",
    shift: true,
    when: (s) => held(s, "RECORD") || s.record === "armed",
    priority: 5,
    run: (s, _ev, ctx) => {
      const next = barsOf(ctx) * 2;
      if (next > maxBarsOf(ctx)) {
        return {
          state: s,
          effects: [screen(String(barsOf(ctx)), "duplicateTooLong", String(maxBarsOf(ctx)), 1400)],
        };
      }
      return {
        state: s,
        effects: [{ type: "duplicateDouble" }, screen(String(next), "duplicated", String(next), 1200)],
      };
    },
  }),

  // ── Overwrite (RECORD → ERASE → +) ──
  rule({
    id: "record:erase+plus:overwrite",
    on: "controlDown",
    control: "PLUS",
    when: (s) => s.record !== "off" && (held(s, "ERASE") || s.overwritePending),
    priority: 25,
    run: (s) => {
      const overwrite = s.overwritePending ? true : !s.overwrite;
      return {
        state: { ...s, overwrite, overwritePending: false, lengthEdit: false },
        effects: [
          screen(overwrite ? "OUr" : "oFF", overwrite ? "overwriteOn" : "overwriteOff", undefined, 1200),
        ],
      };
    },
  }),
];

function lengthChange(s: PanelState, ctx: PanelContext, delta: number): PanelResult {
  const max = maxBarsOf(ctx);
  const bars = clamp(barsOf(ctx) + delta, 1, max);
  const capped = max < MANUAL_MAX_BARS && bars === max && delta > 0;
  const cursor = Math.min(s.stepCursor, bars * perBar(ctx) - 1);
  return {
    state: { ...s, stepCursor: cursor },
    effects: [
      { type: "setLength", bars },
      screen(String(bars), capped ? "patternLengthCapped" : "patternLength", String(bars), 1200),
    ],
  };
}

// ─── Step cursor (MAIN, stopped) ──────────────────────────────────────────────────────

function moveCursor(
  s: PanelState,
  ctx: PanelContext,
  control: "MINUS" | "PLUS",
  byBar: boolean,
): PanelResult {
  const dir = control === "PLUS" ? 1 : -1;
  const delta = byBar ? dir * perBar(ctx) : dir;
  const stepCursor = clamp(s.stepCursor + delta, 0, stepsOf(ctx) - 1);
  const text = stepDisplay(stepCursor, perBar(ctx));
  return { state: { ...s, stepCursor }, effects: [screen(text, "stepCursor", text, 1200)] };
}

function startRepeat(r: PanelResult, control: "MINUS" | "PLUS", shift: boolean, source: string): PanelResult {
  // A one-shot click has no hold to repeat.
  if (source === "click") return r;
  return {
    state: { ...r.state, repeat: { control, shift } },
    effects: [...r.effects, { type: "timer", id: "repeat", ms: REPEAT_DELAY_MS }],
  };
}

const stepRules: PanelRule[] = [
  rule({
    // −/+ in MAIN while stopped: one step (§9.2, §8.3).
    id: "main:minusplus:step",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    mode: "MAIN",
    when: (_s, ctx) => !ctx.playing,
    run: (s, ev, ctx) =>
      startRepeat(
        moveCursor(s, ctx, ev.control as "MINUS" | "PLUS", false),
        ev.control as "MINUS" | "PLUS",
        false,
        ev.source,
      ),
  }),
  rule({
    // SHIFT + −/+ in MAIN: one bar (§9.5 pro-tip); hold SHIFT + − until 1.1.1 (get-started).
    id: "main:shift+minusplus:bar",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    mode: "MAIN",
    shift: true,
    run: (s, ev, ctx) =>
      startRepeat(
        moveCursor(s, ctx, ev.control as "MINUS" | "PLUS", true),
        ev.control as "MINUS" | "PLUS",
        true,
        ev.source,
      ),
  }),
  rule({
    // SHIFT + pad + −/+ (§9.2, §9.7): nudge that pad's note at the cursor. 近似: one step.
    id: "shift+pad+minusplus:nudge",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    when: (s, _ctx, shift) => shiftedPad(s) !== null || (shift && heldPads(s).length > 0),
    priority: 20,
    run: (s, ev) => {
      const pad = shiftedPad(s) ?? heldPads(s)[0];
      if (!pad) return { state: s, effects: [] };
      const delta = ev.control === "PLUS" ? 1 : -1;
      return {
        state: s,
        effects: [{ type: "nudge", pad, step: s.stepCursor, delta }],
      };
    },
  }),
  rule({
    // SHIFT + X on the selected step (§9.2) — velocity. 近似 9 levels.
    id: "main:shift+x:step-velocity",
    on: "knobSet",
    knob: "x",
    mode: "MAIN",
    when: (s, ctx) => s.knobShift && !ctx.playing,
    run: (s, ev, ctx) => ({
      state: s,
      effects: [
        { type: "stepVelocity", step: s.stepCursor, level: ev.value },
        screen(`v.${ev.value}`, "stepVelocity", `${cursorDisplay(s, ctx)} · ${ev.value}/9`),
      ],
    }),
  }),
  rule({
    // SHIFT + Y on the selected step (§9.2) — note length. 近似 whole steps.
    id: "main:shift+y:step-length",
    on: "knobSet",
    knob: "y",
    mode: "MAIN",
    when: (s, ctx) => s.knobShift && !ctx.playing,
    run: (s, ev, ctx) => ({
      state: s,
      effects: [
        { type: "stepLength", step: s.stepCursor, length: ev.value },
        screen(String(ev.value), "stepLength", `${cursorDisplay(s, ctx)} · ${ev.value}`),
      ],
    }),
  }),
];

// ─── Pads: recording, erase, timing correct ───────────────────────────────────────────

const padRules: PanelRule[] = [
  rule({
    // Recording while playing, or hold RECORD + pad while playing (overdub, §9.1).
    id: "record:pad:playhead",
    on: "padDown",
    when: (s, ctx) => ctx.playing && (s.record === "recording" || held(s, "RECORD")),
    run: (s, ev) => ({
      state: { ...s, lengthEdit: false },
      effects: [
        { type: "auditionPad", pad: ev.pad, velocity: ev.velocity },
        { type: "writePad", pad: ev.pad, velocity: ev.velocity, step: "playhead" },
      ],
    }),
  }),
  rule({
    // Hold RECORD + pad while stopped: write at the step cursor (§9.2). Armed latch = 近似.
    id: "record:pad:step",
    on: "padDown",
    when: (s, ctx) => !ctx.playing && (held(s, "RECORD") || s.record === "armed"),
    run: (s, ev, ctx) => ({
      state: { ...s, lengthEdit: false },
      effects: [
        // A pad press with RECORD armed (button toggled, not held) is the pre-existing direct
        // press — it kept its old route before the panel work, so it keeps it (`device`).
        // Hold RECORD + pad is new: local synth only.
        held(s, "RECORD")
          ? { type: "auditionPad", pad: ev.pad, velocity: ev.velocity }
          : { type: "auditionPad", pad: ev.pad, velocity: ev.velocity, device: true },
        { type: "writePad", pad: ev.pad, velocity: ev.velocity, step: s.stepCursor },
        screen(cursorDisplay(s, ctx), "stepWritten", cursorDisplay(s, ctx), 900),
      ],
    }),
  }),
  rule({
    // Hold ERASE + pad: playing = erase that pad's notes as they pass; stopped = hold until
    // TRK to clear the pad's notes in this pattern (§9.6). The pad does not sound.
    id: "erase+pad",
    on: "padDown",
    held: ["ERASE"],
    run: (s, ev, ctx) => {
      if (ctx.playing) {
        const eraseLive = s.eraseLive.includes(ev.pad) ? s.eraseLive : [...s.eraseLive, ev.pad];
        return { state: { ...s, eraseLive }, effects: [screen("Ers", "erasingLive", ev.pad, 900)] };
      }
      return {
        state: s,
        effects: [
          { type: "timer", id: `eraseTrack:${ev.pad}`, ms: ERASE_HOLD_MS },
          screen("Ers", "eraseHold", "TRK", ERASE_HOLD_MS),
        ],
      };
    },
  }),
  rule({
    // Timing correct (§10.4.2): stopped = quantize the pad's notes; playing = the notes played
    // while held. 近似: Studio notes are always on the grid, so nothing moves.
    id: "timing-correct:pad",
    on: "padDown",
    mode: "TIMING_CORRECT",
    run: (s, ev) => ({
      state: s,
      effects: [
        { type: "auditionPad", pad: ev.pad, velocity: ev.velocity },
        screen("COr", "quantizePad", ev.pad, 900),
      ],
    }),
  }),
  rule({
    // Timing correct + hold pad + −/+ (§9.7, §10.4.2): shift the pad's whole track. 近似 one step.
    id: "timing-correct:pad+minusplus:shift-track",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    mode: "TIMING_CORRECT",
    when: (s) => heldPads(s).length > 0,
    priority: 30,
    run: (s, ev) => {
      const delta = ev.control === "PLUS" ? 1 : -1;
      return {
        state: s,
        effects: heldPads(s).flatMap((pad): PanelEffect[] => [
          { type: "shiftTrack", pad, delta },
          screen(delta > 0 ? "+1" : "-1", "trackShift", `${pad} ${delta > 0 ? "+1" : "-1"}`, 900),
        ]),
      };
    },
  }),
  rule({
    id: "shift+timing:correct",
    on: "controlDown",
    control: "TIMING",
    shift: true,
    run: (s) => ({
      state: { ...s, mode: { kind: "TIMING_CORRECT" } },
      effects: [screen("COr", "timingCorrect", undefined, 1500)],
    }),
  }),
];

// ─── ERASE ────────────────────────────────────────────────────────────────────────────

const eraseRules: PanelRule[] = [
  rule({
    // ERASE alone has no function on the unit (§9.6): show how to use it. While armed it is
    // the middle of RECORD → ERASE → + (overwrite).
    id: "erase:click",
    on: "controlUp",
    control: "ERASE",
    click: true,
    run: (s) => {
      if (s.record !== "off") {
        return {
          state: { ...s, overwritePending: true },
          effects: [screen("Ers", "overwriteHint", undefined, 1500)],
        };
      }
      return { state: s, effects: [screen("Ers", "eraseHint", undefined, 1500)] };
    },
  }),
  rule({
    // SHIFT + ERASE: system settings (manual system page). 近似: a local menu (p8-system.ts)
    // — codes are kept in the panel only, never applied or sent to a unit.
    id: "shift+erase:system",
    on: "controlDown",
    control: "ERASE",
    shift: true,
    run: (s) => {
      const st: PanelState = { ...s, mode: { kind: "SYSTEM" }, systemEntry: "", systemOpen: false };
      return { state: st, effects: [screen("SYS", "systemApprox", undefined, 1500)] };
    },
  }),
  rule({
    // Hold ERASE + SOUND until SND: delete the selected sound (§9.6). 近似: only the pad's
    // LOCAL sample (panel recording / chop / local SOUND pick) is cleared — never anything on
    // a unit, never a file.
    id: "erase+sound:local",
    on: "controlDown",
    control: "SOUND",
    held: ["ERASE"],
    run: (s) => ({
      state: s,
      effects: [
        { type: "timer", id: "eraseSound", ms: ERASE_HOLD_MS },
        screen("Snd", "soundDeleteHold", undefined, ERASE_HOLD_MS),
      ],
    }),
  }),
  // Hold ERASE + MAIN (clear / delete scene, §9.6) lives in p5-rules.ts.
  rule({
    // Hold ERASE + GROUP until PTN: clear the current pattern (§9.6). Group is not switched.
    id: "erase+group:pattern",
    on: "groupDown",
    held: ["ERASE"],
    run: (s) => ({
      state: s,
      effects: [
        { type: "timer", id: "erasePattern", ms: ERASE_HOLD_MS },
        screen("Ers", "eraseHold", "PTN", ERASE_HOLD_MS),
      ],
    }),
  }),
];

// ─── SHIFT + GROUP ────────────────────────────────────────────────────────────────────

function copy(s: PanelState, ctx: PanelContext): PanelResult {
  const pad = shiftedPad(s) ?? heldPads(s)[0] ?? null;
  if (pad) {
    // Hold pad + SHIFT + C (§9.4, whats-new): that pad's notes only.
    return {
      state: { ...s, copyPresses: 0 },
      effects: [{ type: "copy", scope: "pad", bar: 0, pad }, screen("CoP", "copyPad", pad, 1200)],
    };
  }
  const twice = s.copyPresses === 1 && ctx.now - s.lastCopyAt <= COPY_DOUBLE_MS;
  const bar = Math.floor(s.stepCursor / perBar(ctx));
  return {
    state: { ...s, copyPresses: twice ? 2 : 1, lastCopyAt: ctx.now },
    effects: [
      { type: "copy", scope: twice ? "pattern" : "bar", bar },
      twice
        ? screen("PTN", "copyPattern", undefined, 1200)
        : screen(`b.${bar + 1}`, "copyBar", String(bar + 1), 1200),
    ],
  };
}

function paste(s: PanelState, ctx: PanelContext): PanelResult {
  const pad = shiftedPad(s) ?? heldPads(s)[0] ?? null;
  const bar = Math.floor(s.stepCursor / perBar(ctx));
  return {
    state: { ...s, copyPresses: 0 },
    effects: pad
      ? [{ type: "paste", bar, pad }, screen("PAS", "pastePad", pad, 1200)]
      : [{ type: "paste", bar }, screen("PAS", "paste", String(bar + 1), 1200)],
  };
}

const groupRules: PanelRule[] = [
  rule({
    // SHIFT + A new pattern / B undo / C copy / D paste (§8.3, §9.5). Hold pad + SHIFT + C/D
    // arrives with the SHIFT latch already spent on the pad, hence the shifted-pad predicate.
    id: "shift+group:edit",
    on: "groupDown",
    when: (s, _ctx, shift) =>
      (shift || shiftedPad(s) !== null) &&
      s.mode.kind !== "SOUND" &&
      s.mode.kind !== "SOUND_EDIT" &&
      !held(s, "ERASE"),
    run: (s, ev, ctx) => {
      switch (ev.group) {
        case "A":
          return {
            state: { ...s, stepCursor: 0, copyPresses: 0 },
            effects: [{ type: "newPattern" }, screen("nEU", "newPattern", undefined, 1200)],
          };
        case "B":
          return {
            state: { ...s, copyPresses: 0 },
            effects:
              ctx.canUndo === false
                ? [screen("---", "undoEmpty", undefined, 900)]
                : [{ type: "undo" }, screen("Und", "undo", undefined, 900)],
          };
        case "C":
          return copy(s, ctx);
        case "D":
          return paste(s, ctx);
      }
      return { state: s, effects: [] };
    },
  }),
  // SOUND-mode SHIFT + C / D (copy / paste pad sounds, §9.5) lives in p5-rules.ts.
];

// ─── Hold GROUP + −/+ / digits: pick a pattern (§8.3) ────────────────────────────────
// 近似: Studio has no per-group patterns; every group browses the one list of saved
// patterns (the Beat view's pattern list) and loads the pick into the editor.

const groupHeld = (s: PanelState) => heldGroups(s).length > 0 && !held(s, "ERASE");

const patternRules: PanelRule[] = [
  rule({
    id: "group+minusplus:pattern",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    when: (s) => groupHeld(s),
    priority: 40,
    run: (s, ev) => ({
      state: s,
      effects: [{ type: "selectPattern", delta: ev.control === "PLUS" ? 1 : -1 }],
    }),
  }),
  rule({
    id: "group+digits:pattern-number",
    on: "padDown",
    when: (s) => groupHeld(s),
    priority: 40,
    run: (s, ev) => {
      const digit = /^[0-9]$/.test(ev.pad) ? ev.pad : "";
      if (ev.pad === "Enter" && s.patternEntry) {
        return {
          state: { ...s, patternEntry: "" },
          effects: [{ type: "selectPattern", index: Number(s.patternEntry) }],
        };
      }
      const patternEntry = `${s.patternEntry}${digit}`.slice(-2);
      return {
        state: { ...s, patternEntry },
        effects: [screen(`P${patternEntry.padStart(2, "0")}`, "patternEntry", patternEntry, 1500)],
      };
    },
  }),
];

export const P2_RULES: PanelRule[] = [
  ...patternRules,
  ...recordRules,
  ...stepRules,
  ...padRules,
  ...eraseRules,
  ...groupRules,
];

// ─── Timers ───────────────────────────────────────────────────────────────────────────

type TimerHandler = (s: PanelState, id: string, ctx: PanelContext) => PanelResult;

export const P2_TIMERS: Record<string, TimerHandler> = {
  eraseSound: (s, _id, ctx) => {
    if (!held(s, "ERASE") || !held(s, "SOUND")) return { state: s, effects: [] };
    const ref = s.selectedPad ?? { group: ctx.group ?? "A", pad: "." as PadKey };
    const label = `${ref.group}${ref.pad}`;
    return {
      state: s,
      effects: [{ type: "clearLocalSample", label }, screen("Snd", "soundLocalCleared", label, 1500)],
    };
  },
  /** Sent by `Ep133Unit` when playback stops elsewhere (Beat view, end of pass): disarm (§9.1). */
  transportStopped: (s) =>
    s.record === "recording" || s.record === "countIn"
      ? { state: recordOff(s), effects: [] }
      : { state: s, effects: [] },
  countIn: (s, id, ctx) => {
    if (s.record !== "countIn") return { state: s, effects: [] };
    if (s.countInLeft > 0) {
      const left = s.countInLeft - 1;
      return {
        state: { ...s, countInLeft: left },
        effects: [
          { type: "metronomeClick", accent: false, volume: s.metronomeVolume },
          { type: "timer", id, ms: ms(ctx) },
          screen(String(left + 1), "countIn", String(left + 1), ms(ctx)),
        ],
      };
    }
    return {
      state: { ...s, record: "recording", countInLeft: 0 },
      effects: [
        { type: "transport", action: id.endsWith(":restart") ? "restart" : "play" },
        screen("rEc", "recording", undefined, 900),
      ],
    };
  },
  eraseTrack: (s, id, ctx) => {
    const pad = id.slice("eraseTrack:".length) as PadKey;
    if (ctx.playing || !held(s, "ERASE") || s.held[`pad:${pad}` as HeldId] === undefined) {
      return { state: s, effects: [] };
    }
    return { state: s, effects: [{ type: "clearPadTrack", pad }, screen("TRK", "trackCleared", pad, 1200)] };
  },
  erasePattern: (s) => {
    if (!held(s, "ERASE") || heldGroups(s).length === 0) return { state: s, effects: [] };
    return {
      state: { ...s, stepCursor: 0 },
      effects: [{ type: "clearPattern" }, screen("PTN", "patternCleared", undefined, 1200)],
    };
  },
  repeat: (s, _id, ctx) => {
    const rep = s.repeat;
    if (!rep || !held(s, rep.control)) return { state: { ...s, repeat: null }, effects: [] };
    const moved = moveCursor(s, ctx, rep.control, rep.shift);
    return {
      state: moved.state,
      effects: [...moved.effects, { type: "timer", id: "repeat", ms: REPEAT_MS }],
    };
  },
};

// ─── Releases ─────────────────────────────────────────────────────────────────────────

type ReleaseHook = (
  before: PanelState,
  after: PanelState,
  event: PanelEvent,
  ctx: PanelContext,
) => PanelResult;

export const P2_RELEASE_HOOKS: ReleaseHook[] = [
  (_before, s, event) => {
    if (event.type === "padUp") {
      const effects: PanelEffect[] = [{ type: "cancelTimer", id: `eraseTrack:${event.pad}` }];
      const eraseLive = s.eraseLive.filter((p) => p !== event.pad);
      return { state: eraseLive.length === s.eraseLive.length ? s : { ...s, eraseLive }, effects };
    }
    if (event.type === "groupUp") {
      const effects: PanelEffect[] = [{ type: "cancelTimer", id: "erasePattern" }];
      // Releasing the last held group commits a typed pattern number.
      if (s.patternEntry && heldGroups(s).length === 0) {
        effects.push({ type: "selectPattern", index: Number(s.patternEntry) });
        return { state: { ...s, patternEntry: "" }, effects };
      }
      return { state: s, effects };
    }
    if (event.type === "controlUp" && event.control === "ERASE") {
      const effects: PanelEffect[] = [{ type: "cancelTimer", id: "erasePattern" }];
      for (const pad of heldPads(s)) effects.push({ type: "cancelTimer", id: `eraseTrack:${pad}` });
      return { state: s.eraseLive.length ? { ...s, eraseLive: [] } : s, effects };
    }
    if (event.type === "controlUp" && (event.control === "MINUS" || event.control === "PLUS")) {
      if (s.repeat?.control !== event.control) return { state: s, effects: [] };
      return { state: { ...s, repeat: null }, effects: [{ type: "cancelTimer", id: "repeat" }] };
    }
    return { state: s, effects: [] };
  },
];
