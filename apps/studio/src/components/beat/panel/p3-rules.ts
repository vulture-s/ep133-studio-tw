/**
 * P3 panel rules: KEYS mode (§9.3, §12.2, whats-new OS 2.5), note repeat and its latch
 * (§10.4.1) and the KEYS-mode arpeggio (§10.4.1, whats-new).
 *
 * Like `p2-rules.ts` this module only imports *types* from `panel-machine` (which imports
 * it), so there is no runtime import cycle. Every effect here is local: KEYS notes play
 * through the browser synth (`auditionKeys`), recordings go into the editor store. Nothing
 * is sent to a device.
 *
 * Readings the manual leaves open are marked 推定 (待實機核對) here and in the checklist:
 * - Pad → note layout: the 12 pads in the EP-133's own pad/note order (`.` `0` ENTER `1`…`9`,
 *   bottom-left upwards — the same order `padToNote` uses), ascending. Chromatic scale =
 *   one semitone per pad; any other scale = one scale degree per pad (§12.2 "transposed
 *   across a scale"; §9.3 says "chromatically" — the chromatic scale is the default).
 * - The selected sound plays at its own pitch on the root pad of octave 3 (C3–B3, which is
 *   also what Studio's tutorial promises). Octaves 1–5. Above B5 the notes fold back one
 *   octave, so the top pads repeat the same octave (§9.3 "the notes from the same octave
 *   will repeat").
 * - Hold KEYS + pad (transpose, §9.3) and hold KEYS + X (key, OS 2.5) set the same root.
 * - Scale list: only CHR/MAJ/MIN are obvious and BLU/H.MI/M.MI are in whats-new; the rest
 *   of the list and its order are 推定. Screen codes `S.01`…, the key letter with a dot for
 *   sharp and `6` for G (the 7-segment font has no G) are 推定.
 * - "Select a pad" = the last pad pressed outside KEYS mode (any group); before any pad has
 *   been pressed: pad `.` of the current group.
 * - Note repeat stops when TIMING or the pad is released; the interval is the pattern's
 *   TIMING interval (P1) at the current BPM, timed by the browser (not locked to the
 *   playhead — 近似). While recording, repeats of the current group are written at the
 *   playhead (whats-new: "Only record note repeats for the currently selected group").
 * - Arpeggio needs a oneshot or legato sound. Studio has no play-mode field yet (P5 adds
 *   sound edit play mode): `ctx.playModeOf` is the hook, and without it every sound counts
 *   as oneshot.
 * - Recording in KEYS mode (9.6, 近似): Studio's pattern text cannot give a pad track a
 *   pitch per hit (koii-notation refuses a `notes` line on a pad track; only `chN` tracks
 *   carry pitches), so RECORD + pad writes the rhythm onto the selected sound's pad track
 *   and the pitch is not stored. ERASE + pad clears the selected sound's notes (stopped: hold
 *   until TRK; playing: as the playhead passes).
 * - Key / scale are kept per Studio session (近似: Studio has no project-level slot).
 */
import { type GroupId, noteName, PAD_KEYS, type PadKey } from "@ep133/core/device";
import type {
  HeldId,
  KnobBinding,
  KnobId,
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

// ─── Keys: layout ─────────────────────────────────────────────────────────────────────

export interface Scale {
  /** Code shown in the status line (manual codes where the manual gives one). */
  code: string;
  /** Semitone offsets of one octave; chromatic = all 12. */
  intervals: readonly number[];
}

/** 推定 list (only BLU / H.MI / M.MI and the idea of a chromatic default are documented). */
export const SCALES: readonly Scale[] = [
  { code: "CHR", intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  { code: "MAJ", intervals: [0, 2, 4, 5, 7, 9, 11] },
  { code: "MIN", intervals: [0, 2, 3, 5, 7, 8, 10] },
  { code: "DOR", intervals: [0, 2, 3, 5, 7, 9, 10] },
  { code: "PHR", intervals: [0, 1, 3, 5, 7, 8, 10] },
  { code: "LYD", intervals: [0, 2, 4, 6, 7, 9, 11] },
  { code: "MIX", intervals: [0, 2, 4, 5, 7, 9, 10] },
  { code: "LOC", intervals: [0, 1, 3, 5, 6, 8, 10] },
  { code: "P.MA", intervals: [0, 2, 4, 7, 9] },
  { code: "P.MI", intervals: [0, 3, 5, 7, 10] },
  { code: "BLU", intervals: [0, 3, 5, 6, 7, 10] },
  { code: "H.MI", intervals: [0, 2, 3, 5, 7, 8, 11] },
  { code: "M.MI", intervals: [0, 2, 3, 5, 7, 9, 11] },
];

export const KEYS_OCTAVE_MIN = 1;
export const KEYS_OCTAVE_MAX = 5;
export const KEYS_DEFAULT_OCTAVE = 3;
/** The note at which the selected sample plays at its own pitch (C3, 推定). */
export const KEYS_SAMPLE_ROOT = 48;
/** Highest note; anything above folds down an octave (§9.3). B5. */
export const KEYS_MAX_NOTE = 83;

export interface PadRef {
  group: GroupId;
  pad: PadKey;
}

export interface KeysSettings {
  octave: number;
  /** 0–11 (C … B): set by hold KEYS + pad and by hold KEYS + X. */
  root: number;
  /** Index into {@link SCALES}. */
  scale: number;
}

export const DEFAULT_KEYS_SETTINGS: KeysSettings = { octave: KEYS_DEFAULT_OCTAVE, root: 0, scale: 0 };

/** Note (MIDI) a pad plays in KEYS mode. */
export function keysNote(settings: KeysSettings, pad: PadKey): number {
  const idx = Math.max(0, PAD_KEYS.indexOf(pad));
  const scale = SCALES[settings.scale] ?? SCALES[0];
  const intervals = scale?.intervals ?? [0];
  const n = intervals.length;
  const degree = (intervals[idx % n] ?? 0) + 12 * Math.floor(idx / n);
  let note = 12 * (settings.octave + 1) + settings.root + degree;
  while (note > KEYS_MAX_NOTE) note -= 12;
  return note;
}

/** Semitones the selected sample is shifted by for a KEYS pad. */
export function keysSemitones(settings: KeysSettings, pad: PadKey): number {
  return keysNote(settings, pad) - KEYS_SAMPLE_ROOT;
}

const KEY_LETTERS = ["C", "C.", "d", "d.", "E", "F", "F.", "6", "6.", "A", "A.", "b"] as const;

/** 7-segment text for a key: letter in the first digit, dot = sharp, `6` = G (推定). */
export function keyDisplay(root: number, suffix = ""): string {
  const letter = KEY_LETTERS[((root % 12) + 12) % 12] ?? "C";
  return `${letter}${suffix.padStart(2, " ")}`;
}

const keyName = (root: number) => noteName(60 + (((root % 12) + 12) % 12)).replace(/-?\d+$/, "");

export function settingsOf(s: PanelState): KeysSettings {
  return { octave: s.keysOctave, root: s.keysRoot, scale: s.keysScale };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────────────

const rule = <T extends RuleEventType>(r: PanelRule<T>): PanelRule => r as unknown as PanelRule;

const screen = (display: string, status: PanelStatusKey, value?: string, holdMs?: number): PanelEffect => ({
  type: "screen",
  display,
  status,
  value,
  holdMs,
});

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const held = (s: PanelState, c: PanelControl) => s.held[`fn:${c}` as HeldId] !== undefined;
const groupOf = (ctx: PanelContext): GroupId => ctx.group ?? "A";

/** The sound KEYS mode plays: the KEYS source, else the selected pad, else `.` of the group. */
export function keysSourceOf(s: PanelState, ctx: PanelContext): PadRef {
  return s.keysSource ?? s.selectedPad ?? { group: groupOf(ctx), pad: "." };
}

const label = (p: PadRef) => `${p.group}${p.pad}`;

function rangeText(s: PanelState): string {
  const settings = settingsOf(s);
  const notes = PAD_KEYS.map((p) => keysNote(settings, p));
  return `${noteName(Math.min(...notes))}–${noteName(Math.max(...notes))}`;
}

function keysSummary(s: PanelState, ctx: PanelContext): string {
  const scale = SCALES[s.keysScale]?.code ?? "CHR";
  return `${label(keysSourceOf(s, ctx))} · ${keyName(s.keysRoot)} ${scale} · ${rangeText(s)}`;
}

/** Plays `pad` of the KEYS keyboard. */
function keysPlay(s: PanelState, ctx: PanelContext, pad: PadKey, velocity: number): PanelEffect {
  const source = keysSourceOf(s, ctx);
  const settings = settingsOf(s);
  return {
    type: "auditionKeys",
    group: source.group,
    pad: source.pad,
    key: pad,
    note: keysNote(settings, pad),
    semitones: keysSemitones(settings, pad),
    velocity,
  };
}

function noteScreen(s: PanelState, ctx: PanelContext, pad: PadKey): PanelEffect {
  const note = keysNote(settingsOf(s), pad);
  return screen(
    keyDisplay(note % 12, String(Math.floor(note / 12) - 1)),
    "keysNote",
    `${noteName(note)} · ${label(keysSourceOf(s, ctx))}`,
    500,
  );
}

/** Same hold as P2's ERASE + pad → TRK (推定). */
export const KEYS_ERASE_HOLD_MS = 1000;

// ─── Note repeat ──────────────────────────────────────────────────────────────────────

/** One pad repeating: `keys` = it is a KEYS-mode key (plays the KEYS sound at its note). */
export interface RepeatEntry {
  group: GroupId;
  pad: PadKey;
  velocity: number;
  keys?: { source: PadRef; note: number; semitones: number };
}

const NOTE_BEATS: Record<string, number> = {
  "1/1": 4,
  "1/2": 2,
  "1/4": 1,
  "1/8": 0.5,
  "1/8t": 1 / 3,
  "1/16": 0.25,
  "1/16t": 1 / 6,
  "1/32": 0.125,
};

/** Note repeat interval in ms for the TIMING interval at this BPM (§10.4.1). */
export function repeatIntervalMs(grid: string, bpm: number): number {
  const beats = NOTE_BEATS[grid.toLowerCase()] ?? 0.25;
  return (beats * 60000) / Math.max(1, bpm);
}

const sameEntry = (a: RepeatEntry, b: RepeatEntry) => a.group === b.group && a.pad === b.pad;

function entryFor(s: PanelState, ctx: PanelContext, pad: PadKey, velocity: number): RepeatEntry {
  if (!s.keys) return { group: groupOf(ctx), pad, velocity };
  const settings = settingsOf(s);
  return {
    group: groupOf(ctx),
    pad,
    velocity,
    keys: {
      source: keysSourceOf(s, ctx),
      note: keysNote(settings, pad),
      semitones: keysSemitones(settings, pad),
    },
  };
}

function playEntry(s: PanelState, ctx: PanelContext, e: RepeatEntry): PanelEffect[] {
  const effects: PanelEffect[] = e.keys
    ? [
        {
          type: "auditionKeys",
          group: e.keys.source.group,
          pad: e.keys.source.pad,
          key: e.pad,
          note: e.keys.note,
          semitones: e.keys.semitones,
          velocity: e.velocity,
        },
      ]
    : [{ type: "auditionPad", pad: e.pad, velocity: e.velocity, group: e.group }];
  // Recording: only repeats of the currently selected group are written (whats-new).
  if (ctx.playing && s.record === "recording" && e.group === groupOf(ctx)) {
    const target = e.keys ? e.keys.source : e;
    effects.push({
      type: "writePad",
      pad: target.pad,
      group: target.group,
      velocity: e.velocity,
      step: "playhead",
    });
  }
  return effects;
}

/** Arpeggio: KEYS mode, several pads held with TIMING, oneshot / legato sound (§10.4.1). */
export function arpeggioActive(s: PanelState, ctx: PanelContext): boolean {
  if (!s.keys || s.noteRepeat.length < 2) return false;
  const source = keysSourceOf(s, ctx);
  const mode = ctx.playModeOf?.(label(source)) ?? "oneshot";
  return mode === "oneshot" || mode === "legato";
}

/** One tick of note repeat (also the first hit when a repeat starts). */
function repeatTick(s: PanelState, ctx: PanelContext): PanelResult {
  const effects: PanelEffect[] = [];
  let next = s;
  for (const e of s.repeatLatched) effects.push(...playEntry(s, ctx, e));
  if (arpeggioActive(s, ctx)) {
    const e = s.noteRepeat[s.arpIndex % s.noteRepeat.length];
    if (e) effects.push(...playEntry(s, ctx, e));
    next = { ...s, arpIndex: s.arpIndex + 1 };
  } else {
    for (const e of s.noteRepeat) {
      if (!s.repeatLatched.some((l) => sameEntry(l, e))) effects.push(...playEntry(s, ctx, e));
    }
  }
  return { state: next, effects };
}

const repeating = (s: PanelState) => s.noteRepeat.length > 0 || s.repeatLatched.length > 0;

function startOrContinue(
  before: PanelState,
  after: PanelState,
  ctx: PanelContext,
  entry: RepeatEntry,
): PanelResult {
  // A new pad starts at once; the timer only (re)starts when nothing was repeating.
  const effects = playEntry(after, ctx, entry);
  if (!repeating(before)) {
    effects.push({ type: "timer", id: "noteRepeat", ms: repeatIntervalMs(ctx.grid, ctx.bpm) });
  }
  return { state: after, effects };
}

function stopIfIdle(s: PanelState): PanelResult {
  return repeating(s)
    ? { state: s, effects: [] }
    : { state: { ...s, arpIndex: 0 }, effects: [{ type: "cancelTimer", id: "noteRepeat" }] };
}

// ─── Rules ────────────────────────────────────────────────────────────────────────────

const keysRules: PanelRule[] = [
  rule({
    // KEYS alone (on release, so hold KEYS + … stays a combo): toggle KEYS mode (§9.3).
    // 推定: pressing KEYS again leaves it.
    id: "keys:click",
    on: "controlUp",
    control: "KEYS",
    click: true,
    run: (s, _ev, ctx) => {
      if (s.keys) {
        return {
          state: { ...s, keys: false, keysSource: null, keysEraseLive: false },
          effects: [screen("PAd", "keysOff", undefined, 900)],
        };
      }
      const source = keysSourceOf(s, ctx);
      const next: PanelState = { ...s, keys: true, keysSource: source };
      return {
        state: next,
        effects: [
          screen(keyDisplay(s.keysRoot, String(s.keysOctave)), "keysOn", keysSummary(next, ctx), 1600),
        ],
      };
    },
  }),
  rule({
    // Hold KEYS + −/+: octave (§9.3, §12.2). Clamped at 1–5 (推定); notes above B5 fold back.
    id: "keys+minusplus:octave",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    held: ["KEYS"],
    run: (s, ev, ctx) => {
      const keysOctave = clamp(
        s.keysOctave + (ev.control === "PLUS" ? 1 : -1),
        KEYS_OCTAVE_MIN,
        KEYS_OCTAVE_MAX,
      );
      const next = { ...s, keysOctave };
      return {
        state: next,
        effects: [screen(`o ${keysOctave}`, "keysOctave", `${keysOctave} · ${keysSummary(next, ctx)}`, 1000)],
      };
    },
  }),
  rule({
    // Hold KEYS + pad: transpose — the pad's position (C … B) becomes the root (§9.3, §12.2).
    id: "keys+pad:transpose",
    on: "padDown",
    held: ["KEYS"],
    run: (s, ev, ctx) => {
      const keysRoot = Math.max(0, PAD_KEYS.indexOf(ev.pad)) % 12;
      const next = { ...s, keysRoot };
      return {
        state: next,
        effects: [
          screen(keyDisplay(keysRoot), "keysKey", `${keyName(keysRoot)} · ${keysSummary(next, ctx)}`, 1000),
        ],
      };
    },
  }),
  rule({
    id: "keys+x:key",
    on: "knobSet",
    knob: "x",
    held: ["KEYS"],
    run: (s, ev, ctx) => {
      const keysRoot = clamp(Math.round(ev.value), 0, 11);
      const next = { ...s, keysRoot };
      return {
        state: next,
        effects: [
          screen(keyDisplay(keysRoot), "keysKey", `${keyName(keysRoot)} · ${keysSummary(next, ctx)}`),
        ],
      };
    },
  }),
  rule({
    id: "keys+y:scale",
    on: "knobSet",
    knob: "y",
    held: ["KEYS"],
    run: (s, ev, ctx) => {
      const keysScale = clamp(Math.round(ev.value), 0, SCALES.length - 1);
      const next = { ...s, keysScale };
      const code = SCALES[keysScale]?.code ?? "";
      return {
        state: next,
        effects: [
          screen(
            `S.${String(keysScale + 1).padStart(2, "0")}`,
            "keysScale",
            `${code} · ${keysSummary(next, ctx)}`,
          ),
        ],
      };
    },
  }),
  rule({
    // KEYS mode: every pad plays the selected sound at its note (§9.3).
    id: "keys:pad:play",
    on: "padDown",
    when: (s) => s.keys,
    priority: 5,
    run: (s, ev, ctx) => ({
      state: s,
      effects: [keysPlay(s, ctx, ev.pad, ev.velocity), noteScreen(s, ctx, ev.pad)],
    }),
  }),
  rule({
    // KEYS mode recording (9.6, 近似: the pitch is not stored, see file header).
    id: "keys:record:pad",
    on: "padDown",
    when: (s, ctx) =>
      s.keys && (held(s, "RECORD") || s.record === "recording" || (s.record === "armed" && !ctx.playing)),
    priority: 10,
    run: (s, ev, ctx) => {
      const source = keysSourceOf(s, ctx);
      const live = ctx.playing && (s.record === "recording" || held(s, "RECORD"));
      if (ctx.playing && !live) return { state: s, effects: [keysPlay(s, ctx, ev.pad, ev.velocity)] };
      return {
        state: { ...s, lengthEdit: false },
        effects: [
          keysPlay(s, ctx, ev.pad, ev.velocity),
          {
            type: "writePad",
            pad: source.pad,
            group: source.group,
            velocity: ev.velocity,
            step: live ? "playhead" : s.stepCursor,
          },
          screen(
            "rEc",
            "keysRecordApprox",
            `${label(source)} ${noteName(keysNote(settingsOf(s), ev.pad))}`,
            900,
          ),
        ],
      };
    },
  }),
  rule({
    // KEYS mode: hold ERASE + pad clears the KEYS sound's notes (§9.3, §9.6; 近似 — no pitch
    // is stored, so every note of that sound goes, not only the pressed key's).
    id: "keys:erase+pad",
    on: "padDown",
    held: ["ERASE"],
    when: (s) => s.keys,
    run: (s, _ev, ctx) => {
      const source = keysSourceOf(s, ctx);
      if (ctx.playing) {
        return {
          state: { ...s, keysEraseLive: true },
          effects: [screen("Ers", "keysEraseApprox", label(source), 900)],
        };
      }
      // Stopped: hold until TRK, like ERASE + pad outside KEYS mode (P2, 1 s 推定).
      return {
        state: s,
        effects: [
          { type: "timer", id: "keysEraseTrack", ms: KEYS_ERASE_HOLD_MS },
          screen("Ers", "eraseHold", "TRK", KEYS_ERASE_HOLD_MS),
        ],
      };
    },
  }),
];

const repeatRules: PanelRule[] = [
  rule({
    // Hold TIMING + pad: note repeat at the TIMING interval (§10.4.1). In KEYS mode with
    // several pads: arpeggio in press order.
    id: "timing+pad:note-repeat",
    on: "padDown",
    held: ["TIMING"],
    run: (s, ev, ctx) => {
      const entry = entryFor(s, ctx, ev.pad, ev.velocity);
      if (s.noteRepeat.some((e) => sameEntry(e, entry))) return { state: s, effects: [] };
      const next: PanelState = { ...s, noteRepeat: [...s.noteRepeat, entry] };
      const what = `${entry.keys ? noteName(entry.keys.note) : `${entry.group}${entry.pad}`} · ${ctx.grid}`;
      if (arpeggioActive(next, ctx)) {
        // Already ticking: the newest pad is the next arpeggio note, then press order repeats.
        return {
          state: { ...next, arpIndex: next.noteRepeat.length - 1 },
          effects: [screen("ArP", "arpeggio", what, 900)],
        };
      }
      const r = startOrContinue(s, next, ctx, entry);
      return { state: r.state, effects: [...r.effects, screen("rPt", "noteRepeat", what, 900)] };
    },
  }),
  rule({
    // TIMING → hold SHIFT + pad: latch note repeat on that pad; same combo again unlatches.
    id: "timing:shift+pad:latch",
    on: "padDown",
    mode: "TIMING",
    shift: true,
    run: (s, ev, ctx) => {
      const entry = entryFor(s, ctx, ev.pad, ev.velocity);
      if (s.repeatLatched.some((e) => sameEntry(e, entry))) {
        const next = { ...s, repeatLatched: s.repeatLatched.filter((e) => !sameEntry(e, entry)) };
        const r = stopIfIdle(next);
        return {
          state: r.state,
          effects: [...r.effects, screen("oFF", "noteRepeatUnlatched", `${entry.group}${entry.pad}`, 900)],
        };
      }
      const next = { ...s, repeatLatched: [...s.repeatLatched, entry] };
      const r = startOrContinue(s, next, ctx, entry);
      return {
        state: r.state,
        effects: [
          ...r.effects,
          screen("rPt", "noteRepeatLatched", `${entry.group}${entry.pad} · ${ctx.grid}`, 1200),
        ],
      };
    },
  }),
];

export const P3_RULES: PanelRule[] = [...keysRules, ...repeatRules];

// ─── Knobs while KEYS is held ─────────────────────────────────────────────────────────

/** Hold KEYS + X = key, + Y = scale (OS 2.5). Takes precedence over the mode's bindings. */
export function keysKnobBinding(s: PanelState, knob: KnobId): KnobBinding | null {
  if (!held(s, "KEYS")) return null;
  return knob === "x"
    ? { label: "key", min: 0, max: 11, value: s.keysRoot, pixelsPerUnit: 10 }
    : { label: "scale", min: 0, max: SCALES.length - 1, value: s.keysScale, pixelsPerUnit: 12 };
}

// ─── Timers / releases ────────────────────────────────────────────────────────────────

type TimerHandler = (s: PanelState, id: string, ctx: PanelContext) => PanelResult;

export const P3_TIMERS: Record<string, TimerHandler> = {
  keysEraseTrack: (s, _id, ctx) => {
    const padHeld = Object.keys(s.held).some((k) => k.startsWith("pad:"));
    if (!s.keys || ctx.playing || !held(s, "ERASE") || !padHeld) return { state: s, effects: [] };
    const source = keysSourceOf(s, ctx);
    return {
      state: s,
      effects: [
        { type: "clearPadTrack", pad: source.pad, group: source.group },
        screen("TRK", "keysEraseApprox", label(source), 1200),
      ],
    };
  },
  noteRepeat: (st, id, ctx) => {
    // Momentary repeats need TIMING and their pad still down (a window blur releases holds
    // without running release hooks).
    const live = held(st, "TIMING")
      ? st.noteRepeat.filter((e) => st.held[`pad:${e.pad}` as HeldId] !== undefined)
      : [];
    // A latched repeat lives only while the panel stays in TIMING mode and on its own group
    // (推定，待實機核對: the manual does not say what ends a latch besides the same combo).
    const latched = st.mode.kind === "TIMING" ? st.repeatLatched.filter((e) => e.group === groupOf(ctx)) : [];
    const s =
      live.length === st.noteRepeat.length && latched.length === st.repeatLatched.length
        ? st
        : { ...st, noteRepeat: live, repeatLatched: latched };
    if (!repeating(s)) return { state: { ...s, arpIndex: 0 }, effects: [] };
    const r = repeatTick(s, ctx);
    return {
      state: r.state,
      effects: [...r.effects, { type: "timer", id, ms: repeatIntervalMs(ctx.grid, ctx.bpm) }],
    };
  },
};

type ReleaseHook = (
  before: PanelState,
  after: PanelState,
  event: PanelEvent,
  ctx: PanelContext,
) => PanelResult;

export const P3_RELEASE_HOOKS: ReleaseHook[] = [
  (_before, s, event) => {
    if (event.type === "padUp" && s.noteRepeat.some((e) => e.pad === event.pad)) {
      return stopIfIdle({ ...s, noteRepeat: s.noteRepeat.filter((e) => e.pad !== event.pad) });
    }
    if (event.type === "controlUp" && event.control === "TIMING" && s.noteRepeat.length > 0) {
      // 推定: releasing TIMING ends a momentary note repeat (a latch runs on while TIMING mode stays).
      return stopIfIdle({ ...s, noteRepeat: [] });
    }
    if (event.type === "controlUp" && event.control === "ERASE") {
      const effects: PanelEffect[] = [{ type: "cancelTimer", id: "keysEraseTrack" }];
      return { state: s.keysEraseLive ? { ...s, keysEraseLive: false } : s, effects };
    }
    if (
      event.type === "padUp" &&
      s.keysEraseLive &&
      !Object.keys(s.held).some((id) => id.startsWith("pad:"))
    ) {
      return { state: { ...s, keysEraseLive: false }, effects: [] };
    }
    return { state: s, effects: [] };
  },
];
