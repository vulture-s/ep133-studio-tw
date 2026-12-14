/**
 * P5 panel rules: SOUND mode + sound edit (§8.1, §8.2), MAIN projects / scenes / song list
 * editor / time signature (§8.3, §8.3.1, §8.4.1, §6), ERASE + MAIN (§9.6), SOUND-mode
 * SHIFT + C / D (§9.5) and the LOOP details (§10.5).
 *
 * Local only — nothing here reaches a device:
 * - Changing a pad's sound (`assignSound`) only changes Studio's browser-synth pad sample;
 *   with a unit connected the unit's own kit is NOT changed (status says so, 近似).
 * - Sound edits (`setSoundParams`) drive the browser synth's per-pad voice; "save" (hold
 *   SHIFT + SOUND 2 s) stores them in this browser. The destructive crop (trim page) never
 *   touches a file: it saves the trim points locally (近似).
 * - Projects 1–9 are local scratch workspaces in this browser (近似: Studio has no projects;
 *   the unit's projects are never switched). Scenes are the Song page's sections (近似).
 *
 * Type-only import of `panel-machine` (no runtime cycle).
 */
import type { GroupId, PadKey } from "@ep133/core/device";
import { COPY_DOUBLE_MS } from "./p2-rules";
import type {
  DigitEntrySpec,
  HeldId,
  KnobBinding,
  KnobId,
  ModeKind,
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
import { soundDisplay, stepSoundNumber } from "./sound-bank";
import {
  AMP_MAX,
  BARS_MAX,
  DEFAULT_SOUND_PARAMS,
  noteName,
  PAN_RANGE,
  PITCH_RANGE,
  PLAY_MODES,
  paramsOf,
  SOUND_EDIT_CODES,
  SOUND_EDIT_PAGES,
  type SoundEditPage,
  type SoundParams,
  TIME_MODES,
} from "./sound-edit";

/** Hold SHIFT + SOUND this long to save (§8.2: two seconds). */
export const SOUND_SAVE_HOLD_MS = 2000;
/** Hold a pad in SOUND mode this long to see its name (推定). */
export const SOUND_NAME_HOLD_MS = 450;
/** Hold ERASE + MAIN this long to clear / delete the scene (§9.6: two seconds). */
export const ERASE_SCENE_HOLD_MS = 2000;
export const SCENE_MAX = 99;
export const PROJECT_COUNT = 9;
/** Time signature ranges (推定 — the manual only says X / Y adjust it). */
export const TIME_SIG_NUM_MAX = 16;
export const TIME_SIG_DENS = [2, 4, 8, 16] as const;

export interface SoundClipEntry {
  number: number | null;
  params: SoundParams;
}
export type SoundClip =
  | { kind: "pad"; entry: SoundClipEntry }
  | { kind: "group"; pads: Partial<Record<PadKey, SoundClipEntry>> };

export interface TimeSignature {
  num: number;
  den: number;
}
export const DEFAULT_TIME_SIG: TimeSignature = { num: 4, den: 4 };

export interface LoopRegion {
  /** First step of the loop, length in steps (pattern grid). */
  start: number;
  length: number;
}

/** P5 part of {@link PanelState}. */
export interface P5State {
  soundParams: Readonly<Record<string, SoundParams>>;
  soundClip: SoundClip | null;
  soundCopyPresses: number;
  lastSoundCopyAt: number;
  /** Current scene (0-based index into the Song page's sections). */
  scene: number;
  /** Song list editor position (0-based). */
  songPos: number;
  /** Time signature per scene index (近似: Studio plays every pattern in 4/4). */
  timeSigs: Readonly<Record<number, TimeSignature>>;
  /** Local project slot 1–9 (近似). */
  project: number;
  loop: LoopRegion | null;
  /** SHIFT + TEMPO held: when and at which step the capture began. */
  loopCapture: { at: number; step: number } | null;
}

export const INITIAL_P5_STATE: P5State = {
  soundParams: {},
  soundClip: null,
  soundCopyPresses: 0,
  lastSoundCopyAt: 0,
  scene: 0,
  songPos: 0,
  timeSigs: {},
  project: 1,
  loop: null,
  loopCapture: null,
};

const PAD_ORDER: readonly PadKey[] = [".", "0", "Enter", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

const rule = <T extends RuleEventType>(r: PanelRule<T>): PanelRule => r as unknown as PanelRule;
const screen = (display: string, status: PanelStatusKey, value?: string, holdMs?: number): PanelEffect => ({
  type: "screen",
  display,
  status,
  value,
  holdMs,
});
const held = (s: PanelState, c: PanelControl) => s.held[`fn:${c}` as HeldId] !== undefined;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const groupOf = (ctx: PanelContext): GroupId => ctx.group ?? "A";
const perBar = (ctx: PanelContext) => ctx.stepsPerBar ?? 16;
const patternSteps = (ctx: PanelContext) => Math.max(1, ctx.steps ?? perBar(ctx));
const stepMs = (ctx: PanelContext) => 60000 / Math.max(1, ctx.bpm) / (perBar(ctx) / 4);

/** The pad SOUND mode / sound edit acts on: the last pad pressed (shown group otherwise A.). */
export function soundTarget(
  s: PanelState,
  ctx: PanelContext,
): { label: string; group: GroupId; pad: PadKey } {
  const ref = s.selectedPad ?? { group: groupOf(ctx), pad: "." as PadKey };
  return { label: `${ref.group}${ref.pad}`, group: ref.group, pad: ref.pad };
}

export function soundEditPage(s: PanelState): SoundEditPage {
  return s.mode.kind === "SOUND_EDIT" ? (SOUND_EDIT_PAGES[s.mode.page] ?? "sound") : "sound";
}

function setParams(s: PanelState, label: string, patch: Partial<SoundParams>): PanelResult {
  const params = { ...paramsOf(s.soundParams, label), ...patch };
  return {
    state: { ...s, soundParams: { ...s.soundParams, [label]: params } },
    effects: [{ type: "setSoundParams", label, params }],
  };
}

function withScreen(r: PanelResult, ...effects: PanelEffect[]): PanelResult {
  return { state: r.state, effects: [...r.effects, ...effects] };
}

function soundLine(ctx: PanelContext, label: string, n: number | null): string {
  const name = n === null ? null : (ctx.sounds?.nameOf(n) ?? null);
  return `${label} · ${n === null ? "—" : soundDisplay(n)}${name ? ` ${name}` : ""}`;
}

/** Assign sound `n` to the target pad: local synth only (never the unit's kit). */
function assign(s: PanelState, ctx: PanelContext, label: string, n: number): PanelResult {
  return {
    state: s,
    effects: [
      { type: "assignSound", label, number: n },
      screen(
        soundDisplay(n),
        ctx.deviceConnected ? "soundAssignedLocal" : "soundAssigned",
        soundLine(ctx, label, n),
        1500,
      ),
    ],
  };
}

// ─── SOUND mode (§8.1) ────────────────────────────────────────────────────────────────

const soundRules: PanelRule[] = [
  rule({
    id: "sound:press",
    on: "controlDown",
    control: "SOUND",
    run: (s, _ev, ctx) => {
      const t = soundTarget(s, ctx);
      const n = ctx.sounds?.numberOfPad(t.label) ?? null;
      return {
        state: { ...s, mode: { kind: "SOUND" } },
        effects: [screen(soundDisplay(n), "soundMode", soundLine(ctx, t.label, n), 1500)],
      };
    },
  }),
  rule({
    // SHIFT + SOUND = sound edit (§8.2). Keeps the page when already editing; starts the
    // hold-2-s save timer (§8.2; on the trim page that is the crop, 近似 below).
    id: "shift+sound:edit",
    on: "controlDown",
    control: "SOUND",
    shift: true,
    run: (s, _ev, ctx) => {
      const page = s.mode.kind === "SOUND_EDIT" ? s.mode.page : 0;
      const code = SOUND_EDIT_CODES[SOUND_EDIT_PAGES[page] ?? "sound"];
      return {
        state: { ...s, mode: { kind: "SOUND_EDIT", page } },
        effects: [
          screen(code, "soundEditPage", `${soundTarget(s, ctx).label} · ${page + 1}/6`, 1500),
          { type: "timer", id: "soundSave", ms: SOUND_SAVE_HOLD_MS },
        ],
      };
    },
  }),
  rule({
    id: "sound:minusplus:number",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    mode: "SOUND",
    priority: 10,
    run: (s, ev, ctx) => soundStep(s, ctx, ev.control === "PLUS" ? 1 : -1),
  }),
  rule({
    id: "sound:shift+minusplus:tens",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    mode: "SOUND",
    shift: true,
    priority: 10,
    run: (s, ev, ctx) => soundStep(s, ctx, ev.control === "PLUS" ? 10 : -10),
  }),
  rule({
    // A pad in SOUND mode selects it, plays it (local synth) and shows its number; held, its
    // name (§8.1 pro-tip).
    id: "sound:pad",
    on: "padDown",
    mode: "SOUND",
    when: (s, ctx) => !s.keys && !recordingPads(s, ctx),
    run: (s, ev, ctx) => {
      const group = groupOf(ctx);
      const label = `${group}${ev.pad}`;
      const n = ctx.sounds?.numberOfPad(label) ?? null;
      return {
        state: s,
        effects: [
          { type: "auditionLocal", group, pad: ev.pad, velocity: ev.velocity },
          screen(soundDisplay(n), "soundPad", soundLine(ctx, label, n), 1200),
          { type: "timer", id: `soundName:${ev.pad}`, ms: SOUND_NAME_HOLD_MS },
        ],
      };
    },
  }),
  rule({
    id: "sound:knob-x:amp",
    on: "knobSet",
    knob: "x",
    mode: "SOUND",
    run: (s, ev, ctx) => {
      const { label } = soundTarget(s, ctx);
      return withScreen(
        setParams(s, label, { amp: ev.value }),
        screen(String(ev.value), "soundAmp", `${label} · ${ev.value}`),
      );
    },
  }),
  rule({
    id: "sound:knob-y:pitch",
    on: "knobSet",
    knob: "y",
    mode: "SOUND",
    run: (s, ev, ctx) => {
      const { label } = soundTarget(s, ctx);
      const v = ev.value > 0 ? `+${ev.value}` : String(ev.value);
      return withScreen(setParams(s, label, { pitch: ev.value }), screen(v, "soundPitch", `${label} · ${v}`));
    },
  }),
];

function recordingPads(s: PanelState, ctx: PanelContext): boolean {
  return held(s, "RECORD") || s.record === "recording" || (s.record === "armed" && !ctx.playing);
}

function soundStep(s: PanelState, ctx: PanelContext, delta: number): PanelResult {
  const { label } = soundTarget(s, ctx);
  const numbers = ctx.sounds?.numbers ?? [];
  if (numbers.length === 0) return { state: s, effects: [screen("---", "soundBankEmpty", undefined, 1200)] };
  const current = ctx.sounds?.numberOfPad(label) ?? null;
  const n = stepSoundNumber(numbers, current, delta);
  if (n === null) return { state: s, effects: [] };
  return assign(s, ctx, label, n);
}

/** Hold SOUND + number pads (§8.1). */
export const SOUND_DIGIT_ENTRY: DigitEntrySpec = {
  maxLength: 3,
  allowDecimal: false,
  preview: (buffer) => ({
    type: "screen",
    display: buffer,
    status: "soundEntry",
    value: buffer,
    holdMs: 1500,
  }),
  commit: (buffer, s, ctx) => {
    const n = Number(buffer);
    const { label } = soundTarget(s, ctx);
    if (!Number.isInteger(n) || !ctx.sounds?.nameOf(n)) {
      return [screen("Err", "soundEntryInvalid", buffer, 1200)];
    }
    return assign(s, ctx, label, n).effects;
  },
};

// ─── Sound edit (§8.2) ────────────────────────────────────────────────────────────────

const soundEditRules: PanelRule[] = [
  rule({
    id: "sound-edit:minusplus:page",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    mode: "SOUND_EDIT",
    priority: 10,
    run: (s, ev, ctx) => {
      const cur = s.mode.kind === "SOUND_EDIT" ? s.mode.page : 0;
      const page =
        (cur + (ev.control === "PLUS" ? 1 : -1) + SOUND_EDIT_PAGES.length) % SOUND_EDIT_PAGES.length;
      const name = SOUND_EDIT_PAGES[page] ?? "sound";
      const effects: PanelEffect[] = [
        screen(SOUND_EDIT_CODES[name], "soundEditPage", `${soundTarget(s, ctx).label} · ${page + 1}/6`, 1500),
      ];
      return { state: { ...s, mode: { kind: "SOUND_EDIT", page } }, effects };
    },
  }),
  rule({
    // Pages 1–5: a pad selects the sound being edited (and plays it, local synth).
    // Page 6 (mute group): a pad joins / leaves its group's mute group (§8.2.6).
    id: "sound-edit:pad",
    on: "padDown",
    mode: "SOUND_EDIT",
    when: (s, ctx) => !s.keys && !recordingPads(s, ctx),
    run: (s, ev, ctx) => {
      const group = groupOf(ctx);
      const label = `${group}${ev.pad}`;
      if (soundEditPage(s) === "mute") {
        const on = !paramsOf(s.soundParams, label).muteGroup;
        const r = setParams(s, label, { muteGroup: on });
        const members = PAD_ORDER.filter((p) => paramsOf(r.state.soundParams, `${group}${p}`).muteGroup);
        return withScreen(
          r,
          { type: "auditionLocal", group, pad: ev.pad, velocity: ev.velocity },
          screen(on ? "In" : "oUt", "muteGroup", `${group}: ${members.join(" ") || "—"}`, 1500),
        );
      }
      return {
        state: s,
        effects: [
          { type: "auditionLocal", group, pad: ev.pad, velocity: ev.velocity },
          screen(
            SOUND_EDIT_CODES[soundEditPage(s)],
            "soundEditPage",
            `${label} · ${(s.mode.kind === "SOUND_EDIT" ? s.mode.page : 0) + 1}/6`,
            1200,
          ),
        ],
      };
    },
  }),
  rule({
    id: "sound-edit:knob",
    on: "knobSet",
    mode: "SOUND_EDIT",
    run: (s, ev, ctx) => soundEditKnob(s, ctx, ev.knob, ev.value),
  }),
];

function soundEditKnob(s: PanelState, ctx: PanelContext, knob: KnobId, value: number): PanelResult {
  const { label } = soundTarget(s, ctx);
  const page = soundEditPage(s);
  const p = paramsOf(s.soundParams, label);
  const show = (display: string, status: PanelStatusKey, text: string, patch: Partial<SoundParams>) =>
    withScreen(setParams(s, label, patch), screen(display, status, `${label} · ${text}`));
  switch (page) {
    case "sound": {
      if (knob === "x") {
        const mode = PLAY_MODES[clamp(value, 0, PLAY_MODES.length - 1)] ?? "oneshot";
        return show(mode === "oneshot" ? "One" : mode === "key" ? "HEY" : "LEG", "soundPlayMode", mode, {
          playMode: mode,
        });
      }
      const pan = value === 0 ? "C" : value < 0 ? `L${-value}` : `R${value}`;
      return show(pan, "soundPan", pan, { pan: value });
    }
    case "trim":
      return knob === "x"
        ? show(String(value), "soundTrimStart", `${value}%`, { trimStart: value })
        : show(String(value), "soundTrimLength", `${value}%`, { trimLength: value });
    case "envelope":
      return knob === "x"
        ? show(String(value), "soundAttack", String(value), { attack: value })
        : show(String(value), "soundRelease", String(value), { release: value });
    case "time": {
      if (knob === "x") {
        const mode = TIME_MODES[clamp(value, 0, TIME_MODES.length - 1)] ?? "off";
        const code = { off: "oFF", bpm: "bPM", bar: "bAr", rev: "rEV" }[mode];
        return show(code, "soundTimeMode", mode, { timeMode: mode });
      }
      if (p.timeMode === "bpm")
        return show(String(value), "soundTimeBpm", String(value), { sampleBpm: value });
      if (p.timeMode === "bar") return show(`b.${value}`, "soundTimeBars", String(value), { bars: value });
      return { state: s, effects: [] };
    }
    case "midi":
      return knob === "x"
        ? show(`c.${value}`, "soundMidiChannel", String(value), { midiChannel: value })
        : show(noteName(value).slice(0, 3), "soundRootNote", noteName(value), { rootNote: value });
    case "mute":
      return { state: s, effects: [] };
  }
}

/** X / Y in SOUND mode and on each sound edit page (merged into the machine's KNOB_BINDINGS). */
export const P5_KNOB_BINDINGS: Partial<
  Record<ModeKind, Partial<Record<KnobId, (s: PanelState, ctx: PanelContext) => KnobBinding | null>>>
> = {
  SOUND: {
    x: (s, ctx) => ({
      label: "soundAmp",
      min: 0,
      max: AMP_MAX,
      value: paramsOf(s.soundParams, soundTarget(s, ctx).label).amp,
      pixelsPerUnit: 2,
    }),
    y: (s, ctx) => ({
      label: "soundPitch",
      min: -PITCH_RANGE,
      max: PITCH_RANGE,
      value: paramsOf(s.soundParams, soundTarget(s, ctx).label).pitch,
      pixelsPerUnit: 8,
    }),
  },
  SOUND_EDIT: {
    x: (s, ctx) => soundEditBinding(s, ctx, "x"),
    y: (s, ctx) => soundEditBinding(s, ctx, "y"),
  },
  LOOP: {
    x: (s, ctx) =>
      s.loop
        ? {
            label: "loopStart",
            min: 0,
            max: Math.max(0, patternSteps(ctx) - 1),
            value: s.loop.start,
            pixelsPerUnit: 6,
            approx: true,
          }
        : null,
    y: (s, ctx) =>
      s.loop
        ? {
            label: "loopLength",
            min: 1,
            max: patternSteps(ctx),
            value: s.loop.length,
            pixelsPerUnit: 6,
            approx: true,
          }
        : null,
  },
  TIMESIG: {
    x: (s) => ({
      label: "timeSigNum",
      min: 1,
      max: TIME_SIG_NUM_MAX,
      value: timeSigOf(s).num,
      pixelsPerUnit: 10,
      approx: true,
    }),
    y: (s) => ({
      label: "timeSigDen",
      min: 0,
      max: TIME_SIG_DENS.length - 1,
      value: Math.max(0, TIME_SIG_DENS.indexOf(timeSigOf(s).den as (typeof TIME_SIG_DENS)[number])),
      pixelsPerUnit: 14,
      approx: true,
    }),
  },
};

function soundEditBinding(s: PanelState, ctx: PanelContext, knob: KnobId): KnobBinding | null {
  const p = paramsOf(s.soundParams, soundTarget(s, ctx).label);
  const b = (
    label: KnobBinding["label"],
    min: number,
    max: number,
    value: number,
    pixelsPerUnit: number,
    approx = true,
  ): KnobBinding => ({ label, min, max, value, pixelsPerUnit, approx });
  switch (soundEditPage(s)) {
    case "sound":
      return knob === "x"
        ? b("soundPlayMode", 0, PLAY_MODES.length - 1, PLAY_MODES.indexOf(p.playMode), 16, false)
        : b("soundPan", -PAN_RANGE, PAN_RANGE, p.pan, 2);
    case "trim":
      return knob === "x"
        ? b("soundTrimStart", 0, 99, p.trimStart, 2)
        : b("soundTrimLength", 1, 100, p.trimLength, 2);
    case "envelope":
      return knob === "x" ? b("soundAttack", 0, 100, p.attack, 2) : b("soundRelease", 0, 100, p.release, 2);
    case "time":
      if (knob === "x")
        return b("soundTimeMode", 0, TIME_MODES.length - 1, TIME_MODES.indexOf(p.timeMode), 16);
      if (p.timeMode === "bpm") return b("soundTimeBpm", 40, 240, p.sampleBpm, 2);
      if (p.timeMode === "bar") return b("soundTimeBars", 1, BARS_MAX, p.bars, 10);
      return null;
    case "midi":
      return knob === "x"
        ? b("soundMidiChannel", 1, 16, p.midiChannel, 8)
        : b("soundRootNote", 0, 127, p.rootNote, 4);
    case "mute":
      return null;
  }
}

// ─── SOUND-mode SHIFT + C / D: copy / paste pad sounds (§9.5) ────────────────────────

const soundCopyRules: PanelRule[] = [
  rule({
    id: "sound:shift+group",
    on: "groupDown",
    shift: true,
    mode: ["SOUND", "SOUND_EDIT"],
    run: (s, ev, ctx) => {
      if (ev.group === "C") return soundCopy(s, ctx);
      if (ev.group === "D") return soundPaste(s, ctx);
      return { state: s, effects: [screen("---", "notYet", `SOUND SHIFT+${ev.group}`, 900)] };
    },
  }),
];

function clipEntry(s: PanelState, ctx: PanelContext, label: string): SoundClipEntry {
  return { number: ctx.sounds?.numberOfPad(label) ?? null, params: paramsOf(s.soundParams, label) };
}

function soundCopy(s: PanelState, ctx: PanelContext): PanelResult {
  const twice = s.soundCopyPresses === 1 && ctx.now - s.lastSoundCopyAt <= COPY_DOUBLE_MS;
  const t = soundTarget(s, ctx);
  if (twice) {
    const group = groupOf(ctx);
    const pads: Partial<Record<PadKey, SoundClipEntry>> = {};
    for (const pad of PAD_ORDER) pads[pad] = clipEntry(s, ctx, `${group}${pad}`);
    return {
      state: { ...s, soundClip: { kind: "group", pads }, soundCopyPresses: 2, lastSoundCopyAt: ctx.now },
      effects: [screen("CoP", "soundCopyGroup", group, 1200)],
    };
  }
  return {
    state: {
      ...s,
      soundClip: { kind: "pad", entry: clipEntry(s, ctx, t.label) },
      soundCopyPresses: 1,
      lastSoundCopyAt: ctx.now,
    },
    effects: [screen("CoP", "soundCopyPad", t.label, 1200)],
  };
}

function pasteEntry(s: PanelState, label: string, entry: SoundClipEntry): PanelResult {
  const r = setParams(s, label, entry.params);
  return entry.number === null
    ? r
    : { state: r.state, effects: [{ type: "assignSound", label, number: entry.number }, ...r.effects] };
}

function soundPaste(s: PanelState, ctx: PanelContext): PanelResult {
  const clip = s.soundClip;
  if (!clip) return { state: s, effects: [screen("---", "soundClipEmpty", undefined, 1000)] };
  const base = { ...s, soundCopyPresses: 0 };
  if (clip.kind === "pad") {
    const { label } = soundTarget(s, ctx);
    return withScreen(
      pasteEntry(base, label, clip.entry),
      screen("PAS", ctx.deviceConnected ? "soundPasteLocal" : "soundPaste", label, 1200),
    );
  }
  const group = groupOf(ctx);
  let r: PanelResult = { state: base, effects: [] };
  for (const pad of PAD_ORDER) {
    const entry = clip.pads[pad];
    if (!entry) continue;
    const next = pasteEntry(r.state, `${group}${pad}`, entry);
    r = { state: next.state, effects: [...r.effects, ...next.effects] };
  }
  return withScreen(r, screen("PAS", ctx.deviceConnected ? "soundPasteLocal" : "soundPaste", group, 1200));
}

// ─── MAIN: projects, scenes, song list, time signature (§8.3, §8.4.1) ───────────────

const sceneCount = (ctx: PanelContext) => ctx.scenes?.count ?? 0;
const sceneCode = (i: number) => String(i + 1).padStart(2, "0");

function selectScene(s: PanelState, ctx: PanelContext, index: number): PanelResult {
  const count = sceneCount(ctx);
  if (count === 0) return { state: s, effects: [screen("---", "sceneNone", undefined, 1500)] };
  const i = clamp(index, 0, Math.min(count, SCENE_MAX) - 1);
  return {
    state: { ...s, scene: i },
    effects: [
      { type: "selectScene", index: i },
      screen(sceneCode(i), "sceneSelected", `${i + 1}/${count}`, 1200),
    ],
  };
}

/**
 * Hold MAIN + number pads (推定 reading of two §8.3 sentences that share the pads): one digit
 * 1–9 then release = switch project; two digits (01–99) = pick that scene.
 */
export const MAIN_DIGIT_ENTRY: DigitEntrySpec = {
  maxLength: 2,
  allowDecimal: false,
  preview: (buffer) => ({
    type: "screen",
    display: buffer.length === 1 ? `P.${buffer}` : buffer,
    status: "mainEntry",
    value: buffer,
    holdMs: 1500,
  }),
  commit: (buffer, s, ctx) => {
    const n = Number(buffer);
    if (buffer.length === 1) {
      if (n < 1 || n > PROJECT_COUNT) return [screen("Err", "projectInvalid", buffer, 1200)];
      return [
        { type: "switchProject", project: n },
        screen(`P.${n}`, ctx.deviceConnected ? "projectLocalConnected" : "projectLocal", String(n), 1500),
      ];
    }
    if (n < 1 || n > SCENE_MAX) return [screen("Err", "sceneInvalid", buffer, 1200)];
    if (n > sceneCount(ctx)) return [screen("---", "sceneMissing", `${n}/${sceneCount(ctx)}`, 1500)];
    return selectScene(s, ctx, n - 1).effects;
  },
  // Hold MAIN + ENTER (nothing typed) = song list editor (§8.3.1).
  enter: (s, ctx) => {
    const pos = clamp(s.scene, 0, Math.max(0, sceneCount(ctx) - 1));
    return {
      state: { ...s, mode: { kind: "SONG" }, songPos: pos },
      effects: [screen(sceneCode(pos), "songEditor", `${pos + 1}/${sceneCount(ctx)}`, 2000)],
    };
  },
};

function timeSigOf(s: PanelState): { num: number; den: number } {
  return s.timeSigs[s.scene] ?? DEFAULT_TIME_SIG;
}

const mainRules: PanelRule[] = [
  rule({
    id: "main+minusplus:scene",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    held: ["MAIN"],
    run: (s, ev, ctx) => selectScene(s, ctx, s.scene + (ev.control === "PLUS" ? 1 : -1)),
  }),
  rule({
    // SHIFT + MAIN = commit (§6.1, §8.3): save the pattern, then duplicate the current scene
    // as the next one (近似: a scene is a Song page section).
    id: "shift+main:commit",
    on: "controlDown",
    control: "MAIN",
    shift: true,
    run: (s, _ev, ctx) => {
      const count = sceneCount(ctx);
      const next = count === 0 ? 0 : clamp(s.scene, 0, count - 1) + 1;
      return {
        state: { ...s, scene: next },
        effects: [
          { type: "commitScene", index: count === 0 ? -1 : clamp(s.scene, 0, count - 1) },
          screen(sceneCode(next), "sceneCommitted", `${next + 1}`, 1500),
        ],
      };
    },
  }),
  rule({
    // Hold ERASE + MAIN two seconds: clear / delete the scene (§9.6).
    id: "erase+main:scene",
    on: "controlDown",
    control: "MAIN",
    held: ["ERASE"],
    run: (s, _ev, ctx) => ({
      state: s,
      effects:
        sceneCount(ctx) === 0
          ? [screen("---", "sceneNone", undefined, 1200)]
          : [
              { type: "timer", id: "eraseScene", ms: ERASE_SCENE_HOLD_MS },
              screen("Ers", "eraseSceneHold", sceneCode(s.scene), ERASE_SCENE_HOLD_MS),
            ],
    }),
  }),
  rule({
    // MAIN + TEMPO = time signature of the current scene (§8.4.1).
    id: "main+tempo:time-signature",
    on: "controlDown",
    control: "TEMPO",
    held: ["MAIN"],
    run: (s) => {
      const ts = timeSigOf(s);
      return {
        state: { ...s, mode: { kind: "TIMESIG" } },
        effects: [screen(`${ts.num}.${ts.den}`, "timeSig", `${ts.num}/${ts.den}`, 1500)],
      };
    },
  }),
  rule({
    id: "timesig:knob",
    on: "knobSet",
    mode: "TIMESIG",
    run: (s, ev) => {
      const ts = timeSigOf(s);
      const next =
        ev.knob === "x"
          ? { ...ts, num: clamp(ev.value, 1, TIME_SIG_NUM_MAX) }
          : { ...ts, den: TIME_SIG_DENS[clamp(ev.value, 0, TIME_SIG_DENS.length - 1)] ?? 4 };
      return {
        state: { ...s, timeSigs: { ...s.timeSigs, [s.scene]: next } },
        effects: [screen(`${next.num}.${next.den}`, "timeSig", `${next.num}/${next.den}`, 1200)],
      };
    },
  }),
];

// ─── Song list editor (§8.3.1) ────────────────────────────────────────────────────────

const songRules: PanelRule[] = [
  rule({
    id: "song:minusplus:position",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    mode: "SONG",
    priority: 10,
    run: (s, ev, ctx) => {
      const count = sceneCount(ctx);
      if (count === 0) return { state: s, effects: [screen("---", "sceneNone", undefined, 1200)] };
      const pos = clamp(s.songPos + (ev.control === "PLUS" ? 1 : -1), 0, count - 1);
      return {
        state: { ...s, songPos: pos, scene: pos },
        effects: [
          { type: "selectScene", index: pos },
          screen(sceneCode(pos), "songPosition", `${pos + 1}/${count}`, 1200),
        ],
      };
    },
  }),
  rule({
    // SHIFT + −/+ changes the scene at this position. 近似: the section's pattern steps
    // through the saved patterns.
    id: "song:shift+minusplus:change",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    mode: "SONG",
    shift: true,
    priority: 10,
    run: (s, ev, ctx) =>
      sceneCount(ctx) === 0
        ? { state: s, effects: [screen("---", "sceneNone", undefined, 1200)] }
        : {
            state: s,
            effects: [
              { type: "songChangeScene", position: s.songPos, delta: ev.control === "PLUS" ? 1 : -1 },
              screen(sceneCode(s.songPos), "songChanged", String(s.songPos + 1), 1200),
            ],
          },
  }),
  rule({
    id: "song:shift+group",
    on: "groupDown",
    mode: "SONG",
    shift: true,
    run: (s, ev, ctx) => {
      const count = sceneCount(ctx);
      switch (ev.group) {
        case "A": {
          // Add a scene after the current position (a new arrangement starts with one).
          const pos = count === 0 ? 0 : s.songPos + 1;
          return {
            state: { ...s, songPos: pos, scene: pos },
            effects: [
              { type: "songAddScene", position: pos },
              screen(sceneCode(pos), "songAdded", String(pos + 1), 1200),
            ],
          };
        }
        case "C":
          if (count === 0) return { state: s, effects: [screen("---", "sceneNone", undefined, 1200)] };
          return {
            state: { ...s, songPos: clamp(s.songPos, 0, Math.max(0, count - 2)) },
            effects: [
              { type: "songCut", position: s.songPos },
              screen("CUt", "songCut", String(s.songPos + 1), 1200),
            ],
          };
        case "D":
          return {
            state: s,
            effects: [
              { type: "songInsert", position: s.songPos },
              screen("InS", "songInsert", String(s.songPos + 1), 1200),
            ],
          };
        default:
          return { state: s, effects: [screen("---", "notYet", `SONG SHIFT+${ev.group}`, 900)] };
      }
    },
  }),
];

// ─── LOOP (§10.5) ─────────────────────────────────────────────────────────────────────

const loopRules: PanelRule[] = [
  rule({
    // SHIFT + TEMPO starts a loop capture; how long TEMPO stays down sets its length (release
    // hook below). 近似: Studio keeps playing the whole pattern; the loop region is the panel's.
    id: "shift+tempo:loop-capture",
    on: "controlDown",
    control: "TEMPO",
    shift: true,
    run: (s, _ev, ctx) => {
      const step = ctx.playing ? (ctx.playheadStep ?? s.stepCursor) : s.stepCursor;
      return {
        state: { ...s, loopCapture: { at: ctx.now, step: step % patternSteps(ctx) } },
        effects: [screen("LP", "loopCapture", undefined, 1500)],
      };
    },
  }),
  rule({
    id: "loop:knob",
    on: "knobSet",
    mode: "LOOP",
    run: (s, ev, ctx) => {
      if (!s.loop) return { state: s, effects: [] };
      const steps = patternSteps(ctx);
      const loop =
        ev.knob === "x"
          ? { ...s.loop, start: clamp(ev.value, 0, steps - 1) }
          : { ...s.loop, length: clamp(ev.value, 1, steps) };
      return { state: { ...s, loop }, effects: [loopScreen(loop, ctx)] };
    },
  }),
  rule({
    // TEMPO leaves the loop at once (§10.5).
    id: "loop:tempo:exit",
    on: "controlDown",
    control: "TEMPO",
    mode: "LOOP",
    shift: false,
    run: (s) => ({
      state: { ...s, loop: null, mode: { kind: "MAIN" } },
      effects: [{ type: "cancelTimer", id: "loopExit" }, screen("oFF", "loopOff", undefined, 900)],
    }),
  }),
  rule({
    // MAIN leaves the loop at the next bar (§10.5); stopped = at once.
    id: "loop:main:exit-next-bar",
    on: "controlDown",
    control: "MAIN",
    mode: "LOOP",
    shift: false,
    run: (s, _ev, ctx) => {
      const base: PanelState = { ...s, mode: { kind: "MAIN" } };
      if (!ctx.playing) {
        return {
          state: { ...base, loop: null },
          effects: [
            { type: "legacyPress", control: "MAIN", shifted: false },
            screen("oFF", "loopOff", undefined, 900),
          ],
        };
      }
      const bar = perBar(ctx);
      const at = ctx.playheadStep ?? 0;
      const left = bar - (at % bar);
      return {
        state: base,
        effects: [
          { type: "legacyPress", control: "MAIN", shifted: false },
          { type: "timer", id: "loopExit", ms: Math.round(left * stepMs(ctx)) },
          screen("LP", "loopExitNextBar", undefined, 900),
        ],
      };
    },
  }),
];

function loopScreen(loop: LoopRegion, ctx: PanelContext): PanelEffect {
  const bar = perBar(ctx);
  const at = `${Math.floor(loop.start / bar) + 1}.${(loop.start % bar) + 1}`;
  return screen(String(loop.length), "loopRegion", `${at} · ${loop.length}`, 1200);
}

export const P5_RULES: PanelRule[] = [
  ...soundRules,
  ...soundEditRules,
  ...soundCopyRules,
  ...mainRules,
  ...songRules,
  ...loopRules,
];

// ─── Timers / release hooks ───────────────────────────────────────────────────────────

type TimerHandler = (s: PanelState, id: string, ctx: PanelContext) => PanelResult;

export const P5_TIMERS: Record<string, TimerHandler> = {
  soundSave: (s, _id, ctx) => {
    if (!held(s, "SOUND") || s.mode.kind !== "SOUND_EDIT") return { state: s, effects: [] };
    const crop = soundEditPage(s) === "trim";
    return {
      state: s,
      effects: [
        { type: "saveSounds", crop },
        crop
          ? screen("CrP", "soundCropApprox", soundTarget(s, ctx).label, 2000)
          : screen("SAV", "soundSaved", undefined, 1500),
      ],
    };
  },
  soundName: (s, id, ctx) => {
    const pad = id.slice("soundName:".length) as PadKey;
    if (
      s.held[`pad:${pad}` as HeldId] === undefined ||
      (s.mode.kind !== "SOUND" && s.mode.kind !== "SOUND_EDIT")
    ) {
      return { state: s, effects: [] };
    }
    const label = `${groupOf(ctx)}${pad}`;
    const n = ctx.sounds?.numberOfPad(label) ?? null;
    const name = n === null ? null : ctx.sounds?.nameOf(n);
    return {
      state: s,
      effects: [screen((name ?? "---").slice(0, 3), "soundName", `${label} · ${name ?? "—"}`, 2000)],
    };
  },
  eraseScene: (s, _id, ctx) => {
    if (!held(s, "ERASE") || !held(s, "MAIN")) return { state: s, effects: [] };
    const count = sceneCount(ctx);
    if (count === 0) return { state: s, effects: [] };
    const index = clamp(s.scene, 0, count - 1);
    // The last scene cannot go away (a song always has one): it is cleared instead.
    const clear = count === 1;
    return {
      state: { ...s, scene: clear ? 0 : clamp(index, 0, count - 2) },
      effects: [
        { type: "deleteScene", index, clear },
        screen(clear ? "CLR" : "DEL", clear ? "sceneCleared" : "sceneDeleted", sceneCode(index), 1500),
      ],
    };
  },
  loopExit: (s) =>
    s.loop
      ? { state: { ...s, loop: null }, effects: [screen("oFF", "loopOff", undefined, 900)] }
      : { state: s, effects: [] },
};

type ReleaseHook = (before: PanelState, s: PanelState, event: PanelEvent, ctx: PanelContext) => PanelResult;

export const P5_RELEASE_HOOKS: ReleaseHook[] = [
  (_before, s, event, ctx) => {
    if (event.type === "padUp")
      return { state: s, effects: [{ type: "cancelTimer", id: `soundName:${event.pad}` }] };
    if (event.type !== "controlUp") return { state: s, effects: [] };
    if (event.control === "SOUND") return { state: s, effects: [{ type: "cancelTimer", id: "soundSave" }] };
    if (event.control === "MAIN" || event.control === "ERASE") {
      return { state: s, effects: [{ type: "cancelTimer", id: "eraseScene" }] };
    }
    if (event.control === "TEMPO" && s.loopCapture) {
      // Hold length → loop length, in whole steps (近似: the unit captures audio).
      const steps = patternSteps(ctx);
      const length = clamp(Math.round((ctx.now - s.loopCapture.at) / stepMs(ctx)), 1, steps);
      const loop = { start: s.loopCapture.step, length };
      return {
        state: { ...s, loopCapture: null, loop, mode: { kind: "LOOP" } },
        effects: [{ type: "setLoop", on: true }, loopScreen(loop, ctx)],
      };
    }
    return { state: s, effects: [] };
  },
];

/** Default params helper re-exported for tests. */
export { DEFAULT_SOUND_PARAMS };
