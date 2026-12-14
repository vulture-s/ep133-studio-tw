/**
 * P6 panel rules: FX mode, punch-in FX, FX + GROUP solo, SHIFT + FX output / sidechain (§11–
 * §11.9.1), SAMPLE mode, hands-free sampling and resampling (§10.1), SHIFT + SAMPLE chop
 * (§10.3) and hold SAMPLE + TEMPO tempo match (§8.4.2).
 *
 * Local only — nothing here reaches a device. The effects drive the browser synth's FX
 * engine (`audio/fx-engine.ts`) and the panel sampler (`audio/panel-sampler.ts`, browser
 * microphone / Studio's own output); takes and chops become local pad samples in this browser.
 * Sound, FX voicing, punch-in mapping, slice detection and the BPM estimate are 近似.
 *
 * Choices the manual leaves open (推定, 待實機核對):
 * - FX mode can be entered while stopped too (the manual says "press FX while playing"); the
 *   fader still sets the group's send.
 * - FX + GROUP solo lasts while FX is held; more groups add up. Stopped, FX + GROUP only
 *   selects the group (whats-new: solo also selects the edit group).
 * - Sample mode: a short tap (< {@link SAMPLE_TAP_MS}) on a pad that already has a take plays
 *   it instead of recording over it.
 * - Hands-free + −/+ picks 1–{@link RESAMPLE_MAX_BARS} bars (below 1 = pattern length);
 *   PLAY then starts the transport and records exactly that long.
 * - Chop: 2–12 slices (default 12), GROUP press chops into that group; live chop marks cuts
 *   at pad presses while playing.
 *
 * Type-only import of `panel-machine` (no runtime cycle).
 */
import type { GroupId, PadKey } from "@ep133/core/device";
import {
  FX_CODES,
  FX_DEFAULT_PARAMS,
  FX_EFFECTS,
  type FxEffect,
  PUNCH_FX,
  punchSpec,
} from "@/audio/fx-engine";
import { SAMPLE_SOURCES, type SampleSourceId } from "@/audio/panel-sampler";
import type {
  KnobBinding,
  KnobId,
  ModeKind,
  PanelContext,
  PanelEffect,
  PanelEvent,
  PanelResult,
  PanelRule,
  PanelState,
  PanelStatusKey,
  RuleEventType,
} from "./panel-machine";

/** A tap shorter than this on a pad with a take auditions it (推定). */
export const SAMPLE_TAP_MS = 250;
export const RESAMPLE_MAX_BARS = 16;
export const CHOP_MIN = 2;
export const CHOP_MAX = 12;

export type ChopMode = "equal" | "attack";

export interface P6Sampling {
  label: string;
  group: GroupId;
  pad: PadKey;
  handsFree: boolean;
  at: number;
}

export interface P6State {
  fxEffect: FxEffect;
  fxParams: Readonly<Record<FxEffect, readonly [number, number]>>;
  /** Groups soloed while FX is held (§11). */
  fxSolo: readonly GroupId[];
  /** Punch-in pads held with FX (§11.7). */
  punches: readonly { pad: PadKey; amount: number }[];
  outDrive: number;
  outSpeed: number;
  sidechain: { source: string | null; dest: GroupId | null; length: number; shape: number };
  sampleSource: number;
  sampleLevel: number;
  sampleThreshold: number;
  sampling: P6Sampling | null;
  /** Hands-free −/+ bar count; null = the pattern length (§10.1). */
  resampleBars: number | null;
  tempoMatch: boolean;
  chop: {
    source: string | null;
    group: GroupId | null;
    slices: number;
    mode: ChopMode;
    live: { t0: number; cuts: readonly { pad: PadKey; ms: number }[] } | null;
  };
}

const initialFxParams = (): Record<FxEffect, readonly [number, number]> => ({ ...FX_DEFAULT_PARAMS });

export const INITIAL_P6_STATE: P6State = {
  fxEffect: "delay",
  fxParams: initialFxParams(),
  fxSolo: [],
  punches: [],
  outDrive: 0,
  outSpeed: 50,
  sidechain: { source: null, dest: null, length: 40, shape: 50 },
  sampleSource: 0,
  sampleLevel: 50,
  sampleThreshold: 0,
  sampling: null,
  resampleBars: null,
  tempoMatch: false,
  chop: { source: null, group: null, slices: CHOP_MAX, mode: "equal", live: null },
};

export type P6StatusKey =
  | "fxMode"
  | "fxEffect"
  | "fxParam"
  | "punchIn"
  | "punchOff"
  | "solo"
  | "soloOff"
  | "outputMode"
  | "outputDrive"
  | "outputSpeed"
  | "sidechainMode"
  | "sidechainSource"
  | "sidechainDest"
  | "sidechainLength"
  | "sidechainShape"
  | "sampleMode"
  | "sampleSource"
  | "sampleSourceImpossible"
  | "sampleSourceMono"
  | "sampleLevel"
  | "sampleThreshold"
  | "sampleRecording"
  | "sampleHandsFree"
  | "sampleStopped"
  | "sampleBars"
  | "samplePatternLength"
  | "sampleResample"
  | "sampleSaved"
  | "sampleEmpty"
  | "sampleDenied"
  | "sampleUnsupported"
  | "tempoMatchListening"
  | "tempoMatched"
  | "tempoMatchFailed"
  | "chopMode"
  | "chopSlices"
  | "chopModeEqual"
  | "chopModeAttack"
  | "chopDone"
  | "chopLive"
  | "chopEdge"
  | "chopNoSample";

export type P6KnobLabel =
  | "fxDelayLength"
  | "fxDelayFeedback"
  | "fxReverbLength"
  | "fxReverbColor"
  | "fxDistortionDrive"
  | "fxDistortionColor"
  | "fxChorusRate"
  | "fxChorusFeedback"
  | "fxFilterCutoff"
  | "fxFilterResonance"
  | "fxCompressorDrive"
  | "fxCompressorSpeed"
  | "outputDrive"
  | "outputSpeed"
  | "sidechainLength"
  | "sidechainShape"
  | "sampleLevel"
  | "sampleThreshold"
  | "chopStart"
  | "chopEnd";

export type P6Effect =
  | { type: "fxSelect"; effect: FxEffect; x: number; y: number }
  | { type: "punchFx"; punches: { pad: PadKey; amount: number }[] }
  | { type: "fxSolo"; groups: GroupId[] }
  | { type: "outputComp"; drive: number; speed: number }
  | { type: "sidechain"; source: string | null; dest: GroupId | null; length: number; shape: number }
  /** SAMPLE lamp blinks while in sample mode (§10.1). */
  | { type: "sampleMode"; on: boolean }
  | {
      type: "sampleStart";
      label: string;
      source: SampleSourceId;
      level: number;
      threshold: number;
      handsFree: boolean;
    }
  /** Keep the take as the pad's local sample. */
  | { type: "sampleStop"; label: string }
  /** Drop the take (a tap that auditions instead). */
  | { type: "sampleCancel" }
  | { type: "tempoMatch"; action: "start" | "stop" }
  | { type: "chop"; source: string; group: GroupId; slices: number; mode: ChopMode }
  | { type: "chopLive"; source: string; group: GroupId; cuts: { pad: PadKey; ms: number }[] }
  | { type: "chopAdjust"; label: string; edge: "start" | "end"; value: number };

const rule = <T extends RuleEventType>(r: PanelRule<T>): PanelRule => r as unknown as PanelRule;
const screen = (display: string, status: PanelStatusKey, value?: string, holdMs?: number): PanelEffect => ({
  type: "screen",
  display,
  status,
  value,
  holdMs,
});
const heldGroups = (s: PanelState): GroupId[] =>
  Object.keys(s.held)
    .filter((id) => id.startsWith("group:"))
    .map((id) => id.slice(6) as GroupId);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const groupOf = (ctx: PanelContext): GroupId => ctx.group ?? "A";
const perBar = (ctx: PanelContext) => ctx.stepsPerBar ?? 16;
const barMs = (ctx: PanelContext) => (60000 / Math.max(1, ctx.bpm)) * 4;
const PAD_ORDER: readonly PadKey[] = [".", "0", "Enter", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

const FX_LABELS: Record<FxEffect, readonly [P6KnobLabel, P6KnobLabel]> = {
  delay: ["fxDelayLength", "fxDelayFeedback"],
  reverb: ["fxReverbLength", "fxReverbColor"],
  distortion: ["fxDistortionDrive", "fxDistortionColor"],
  chorus: ["fxChorusRate", "fxChorusFeedback"],
  filter: ["fxFilterCutoff", "fxFilterResonance"],
  compressor: ["fxCompressorDrive", "fxCompressorSpeed"],
};

export function fxSelectEffect(s: PanelState): P6Effect {
  const [x, y] = s.fxParams[s.fxEffect];
  return { type: "fxSelect", effect: s.fxEffect, x, y };
}

export const sampleSourceOf = (s: PanelState) => SAMPLE_SOURCES[s.sampleSource] ?? SAMPLE_SOURCES[0];

const sidechainEffect = (sc: P6State["sidechain"]): P6Effect => ({ type: "sidechain", ...sc });

// ─── FX (§11, §11.7) ──────────────────────────────────────────────────────────────────

const fxRules: PanelRule[] = [
  rule({
    // FX: enter FX mode (§11). 推定: also while stopped.
    id: "fx:press",
    on: "controlDown",
    control: "FX",
    shift: false,
    run: (s) => ({
      state: { ...s, mode: { kind: "FX" } },
      effects: [fxSelectEffect(s), screen(FX_CODES[s.fxEffect], "fxMode", s.fxEffect, 1200)],
    }),
  }),
  rule({
    // FX mode −/+: one of the six effects (§11).
    id: "fx:minusplus:effect",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    mode: "FX",
    priority: 30,
    run: (s, ev) => {
      const i = FX_EFFECTS.indexOf(s.fxEffect);
      const n = FX_EFFECTS.length;
      const fxEffect = FX_EFFECTS[(i + (ev.control === "PLUS" ? 1 : -1) + n) % n] ?? "delay";
      const next = { ...s, fxEffect };
      return {
        state: next,
        effects: [fxSelectEffect(next), screen(FX_CODES[fxEffect], "fxEffect", fxEffect, 1200)],
      };
    },
  }),
  ...(["x", "y"] as const).map((knob) =>
    rule({
      id: `fx:knob-${knob}`,
      on: "knobSet",
      knob,
      mode: "FX",
      run: (s, ev) => {
        const [x, y] = s.fxParams[s.fxEffect];
        const pair: readonly [number, number] = knob === "x" ? [ev.value, y] : [x, ev.value];
        const next = { ...s, fxParams: { ...s.fxParams, [s.fxEffect]: pair } };
        return {
          state: next,
          effects: [
            fxSelectEffect(next),
            screen(String(ev.value), "fxParam", `${s.fxEffect} ${knob.toUpperCase()} ${ev.value}`),
          ],
        };
      },
    }),
  ),
  rule({
    // Hold FX + pad: punch-in FX while held, stackable (§11.7). Pressure = pad velocity (近似).
    id: "fx+pad:punch-in",
    on: "padDown",
    held: ["FX"],
    run: (s, ev) => {
      const amount = clamp(ev.velocity / 127, 0.1, 1);
      const punches = [...s.punches.filter((p) => p.pad !== ev.pad), { pad: ev.pad, amount }];
      return {
        state: { ...s, punches },
        effects: [{ type: "punchFx", punches: [...punches] }, punchScreen(punches)],
      };
    },
  }),
  rule({
    // Hold FX + GROUP while playing: solo, several groups allowed (§11). Also selects the group.
    id: "fx+group:solo",
    on: "groupDown",
    held: ["FX"],
    when: (_s, ctx) => ctx.playing,
    run: (s, ev) => {
      const fxSolo = s.fxSolo.includes(ev.group) ? s.fxSolo : [...s.fxSolo, ev.group];
      return {
        state: { ...s, fxSolo },
        effects: [
          { type: "fxSolo", groups: [...fxSolo] },
          { type: "selectGroup", group: ev.group },
          screen(`S-${fxSolo.join("")}`.slice(0, 4), "solo", fxSolo.join(" + ")),
        ],
      };
    },
  }),
];

function punchScreen(punches: P6State["punches"]): PanelEffect {
  const codes = punches.map((p) => punchSpec(p.pad)?.code ?? p.pad);
  const last = codes[codes.length - 1] ?? "---";
  return screen(last, "punchIn", codes.join(" + "), 900);
}

// ─── Output / sidechain (§11.9, §11.9.1) ──────────────────────────────────────────────

const outputRules: PanelRule[] = [
  rule({
    id: "shift+fx:output",
    on: "controlDown",
    control: "FX",
    shift: true,
    run: (s) => ({
      state: { ...s, mode: { kind: "OUTPUT" } },
      effects: [
        { type: "outputComp", drive: s.outDrive, speed: s.outSpeed },
        screen("oUt", "outputMode", undefined, 1200),
      ],
    }),
  }),
  rule({
    id: "output:plus:sidechain",
    on: "controlDown",
    control: "PLUS",
    mode: "OUTPUT",
    priority: 30,
    run: (s) => ({
      state: { ...s, mode: { kind: "SIDECHAIN" } },
      effects: [screen("SC", "sidechainMode", undefined, 1200)],
    }),
  }),
  rule({
    // 推定: − goes back to the compressor page.
    id: "sidechain:minus:output",
    on: "controlDown",
    control: "MINUS",
    mode: "SIDECHAIN",
    priority: 30,
    run: (s) => ({
      state: { ...s, mode: { kind: "OUTPUT" } },
      effects: [screen("oUt", "outputMode", undefined, 1200)],
    }),
  }),
  rule({
    id: "output:minus:none",
    on: "controlDown",
    control: "MINUS",
    mode: "OUTPUT",
    priority: 30,
    run: (s) => ({ state: s, effects: [screen("oUt", "outputMode", undefined, 700)] }),
  }),
  rule({
    id: "sidechain:plus:none",
    on: "controlDown",
    control: "PLUS",
    mode: "SIDECHAIN",
    priority: 30,
    run: (s) => ({ state: s, effects: [screen("SC", "sidechainMode", undefined, 700)] }),
  }),
  ...(["x", "y"] as const).map((knob) =>
    rule({
      id: `output:knob-${knob}`,
      on: "knobSet",
      knob,
      mode: "OUTPUT",
      run: (s, ev) => {
        const next = knob === "x" ? { ...s, outDrive: ev.value } : { ...s, outSpeed: ev.value };
        return {
          state: next,
          effects: [
            { type: "outputComp", drive: next.outDrive, speed: next.outSpeed },
            screen(String(ev.value), knob === "x" ? "outputDrive" : "outputSpeed", String(ev.value)),
          ],
        };
      },
    }),
  ),
  ...(["x", "y"] as const).map((knob) =>
    rule({
      id: `sidechain:knob-${knob}`,
      on: "knobSet",
      knob,
      mode: "SIDECHAIN",
      run: (s, ev) => {
        const sidechain =
          knob === "x" ? { ...s.sidechain, length: ev.value } : { ...s.sidechain, shape: ev.value };
        return {
          state: { ...s, sidechain },
          effects: [
            sidechainEffect(sidechain),
            screen(String(ev.value), knob === "x" ? "sidechainLength" : "sidechainShape", String(ev.value)),
          ],
        };
      },
    }),
  ),
  rule({
    // Hold a GROUP + pad: that sound is the source (§11.9.1). Its notes trigger the duck.
    id: "sidechain:group+pad:source",
    on: "padDown",
    mode: "SIDECHAIN",
    when: (s) => heldGroups(s).length > 0,
    priority: 40,
    run: (s, ev) => {
      const g = heldGroups(s)[0] ?? "A";
      const sidechain = { ...s.sidechain, source: `${g}${ev.pad}` };
      return {
        state: { ...s, sidechain },
        effects: [
          sidechainEffect(sidechain),
          screen(`${g}${ev.pad}`.slice(0, 4), "sidechainSource", `${g}${ev.pad}`),
        ],
      };
    },
  }),
  rule({
    // GROUP alone in the sidechain page: just show the group (the pad picks the sound).
    id: "sidechain:group",
    on: "groupDown",
    mode: "SIDECHAIN",
    shift: false,
    run: (s, ev) => ({ state: s, effects: [{ type: "selectGroup", group: ev.group }] }),
  }),
  rule({
    // SHIFT + GROUP: destination group (§11.9.1).
    id: "sidechain:shift+group:dest",
    on: "groupDown",
    mode: "SIDECHAIN",
    shift: true,
    run: (s, ev) => {
      const sidechain = { ...s.sidechain, dest: ev.group };
      return {
        state: { ...s, sidechain },
        effects: [sidechainEffect(sidechain), screen(`d-${ev.group}`, "sidechainDest", ev.group)],
      };
    },
  }),
];

// ─── SAMPLE (§10.1) / tempo match (§8.4.2) ────────────────────────────────────────────

function startTake(s: PanelState, ctx: PanelContext, pad: PadKey, handsFree: boolean): PanelResult {
  const group = groupOf(ctx);
  const label = `${group}${pad}`;
  const src = sampleSourceOf(s);
  if (!src?.possible) {
    return { state: s, effects: [screen(src?.code ?? "---", "sampleSourceImpossible", src?.name, 1500)] };
  }
  const sampling: P6Sampling = { label, group, pad, handsFree, at: ctx.now };
  return {
    state: { ...s, sampling, resampleBars: handsFree ? null : s.resampleBars },
    effects: [
      {
        type: "sampleStart",
        label,
        source: src.id,
        level: s.sampleLevel,
        threshold: s.sampleThreshold,
        handsFree,
      },
      screen(handsFree ? "HF" : "rEC", handsFree ? "sampleHandsFree" : "sampleRecording", label, 1500),
    ],
  };
}

const sampleRules: PanelRule[] = [
  rule({
    // SAMPLE: sample mode, lamp blinks (§10.1). Again while hands-free sampling = stop.
    id: "sample:press",
    on: "controlDown",
    control: "SAMPLE",
    shift: false,
    run: (s) => {
      if (s.sampling?.handsFree) {
        const label = s.sampling.label;
        return {
          state: { ...s, sampling: null },
          effects: [
            { type: "sampleStop", label },
            { type: "cancelTimer", id: "sampleEnd" },
            screen("StP", "sampleStopped", label, 1200),
          ],
        };
      }
      const src = sampleSourceOf(s);
      return {
        state: { ...s, mode: { kind: "SAMPLE" } },
        effects: [{ type: "sampleMode", on: true }, screen(src?.code ?? "MIC", "sampleMode", src?.id, 1200)],
      };
    },
  }),
  rule({
    // Hold SAMPLE + TEMPO: listen and match the tempo (§8.4.2, 近似).
    id: "sample+tempo:match",
    on: "controlDown",
    control: "TEMPO",
    held: ["SAMPLE"],
    run: (s) => ({
      state: { ...s, tempoMatch: true },
      effects: [
        { type: "tempoMatch", action: "start" },
        screen("...", "tempoMatchListening", undefined, 3000),
      ],
    }),
  }),
  rule({
    id: "sample:minusplus",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    mode: "SAMPLE",
    priority: 30,
    run: (s, ev) => {
      const d = ev.control === "PLUS" ? 1 : -1;
      if (s.sampling?.handsFree) {
        // Hands-free: −/+ picks how many bars PLAY resamples (null = pattern length).
        const cur = s.resampleBars ?? 0;
        const bars = clamp(cur + d, 0, RESAMPLE_MAX_BARS);
        const resampleBars = bars === 0 ? null : bars;
        return {
          state: { ...s, resampleBars },
          effects: [
            resampleBars === null
              ? screen("PtN", "samplePatternLength", undefined, 1200)
              : screen(`b${resampleBars}`, "sampleBars", String(resampleBars), 1200),
          ],
        };
      }
      const n = SAMPLE_SOURCES.length;
      const sampleSource = (s.sampleSource + d + n) % n;
      const src = SAMPLE_SOURCES[sampleSource];
      return {
        state: { ...s, sampleSource },
        effects: [
          screen(
            src?.code ?? "---",
            !src?.possible ? "sampleSourceImpossible" : src.monoOnly ? "sampleSourceMono" : "sampleSource",
            src?.name,
            1500,
          ),
        ],
      };
    },
  }),
  ...(["x", "y"] as const).map((knob) =>
    rule({
      id: `sample:knob-${knob}`,
      on: "knobSet",
      knob,
      mode: "SAMPLE",
      run: (s, ev) => ({
        state: knob === "x" ? { ...s, sampleLevel: ev.value } : { ...s, sampleThreshold: ev.value },
        effects: [
          screen(String(ev.value), knob === "x" ? "sampleLevel" : "sampleThreshold", String(ev.value)),
        ],
      }),
    }),
  ),
  rule({
    // Sample mode: hold a pad = record while held (§10.1).
    id: "sample:pad:record",
    on: "padDown",
    mode: "SAMPLE",
    shift: false,
    priority: 10,
    run: (s, ev, ctx) => {
      if (s.sampling?.handsFree) {
        // Hands-free running: pads play as usual (sampling another group's sound, whats-new).
        return { state: s, effects: [{ type: "auditionPad", pad: ev.pad, velocity: ev.velocity }] };
      }
      return startTake(s, ctx, ev.pad, false);
    },
  }),
  rule({
    // SHIFT + pad: hands-free — the unit holds the pad; SAMPLE stops (§10.1).
    id: "sample:shift+pad:hands-free",
    on: "padDown",
    mode: "SAMPLE",
    shift: true,
    priority: 10,
    run: (s, ev, ctx) => startTake(s, ctx, ev.pad, true),
  }),
  rule({
    // Hands-free + PLAY: resample the pattern length or the −/+ bars (§10.1).
    id: "sample:hands-free+play:resample",
    on: "controlDown",
    control: "PLAY",
    mode: "SAMPLE",
    when: (s) => s.sampling?.handsFree === true,
    run: (s, _ev, ctx) => {
      const sampling = s.sampling;
      if (!sampling) return { state: s, effects: [] };
      const src = sampleSourceOf(s);
      const bars = s.resampleBars ?? Math.max(1, Math.round((ctx.steps ?? perBar(ctx)) / perBar(ctx)));
      const ms = Math.round(bars * barMs(ctx));
      return {
        state: { ...s, sampling: { ...sampling, at: ctx.now } },
        effects: [
          // Restart the take at the pattern start so it is exactly `bars` long.
          {
            type: "sampleStart",
            label: sampling.label,
            source: src?.id ?? "mic",
            level: s.sampleLevel,
            threshold: 0,
            handsFree: true,
          },
          ...(ctx.playing
            ? [{ type: "transport", action: "restart" } as PanelEffect]
            : [{ type: "transport", action: "play" } as PanelEffect]),
          { type: "timer", id: "sampleEnd", ms },
          screen(`b${bars}`, "sampleResample", String(bars), 1500),
        ],
      };
    },
  }),
];

// ─── CHOP (§10.3) ─────────────────────────────────────────────────────────────────────

function chopInto(s: PanelState, group: GroupId): PanelResult {
  const source = s.chop.source;
  if (!source) return { state: s, effects: [screen("---", "chopNoSample", undefined, 1200)] };
  return {
    state: { ...s, chop: { ...s.chop, group, live: null } },
    effects: [
      { type: "chop", source, group, slices: s.chop.slices, mode: s.chop.mode },
      { type: "selectGroup", group },
      screen(
        `C${s.chop.slices}`,
        "chopDone",
        `${source} → ${group} · ${s.chop.slices} · ${s.chop.mode}`,
        1500,
      ),
    ],
  };
}

const chopRules: PanelRule[] = [
  rule({
    id: "shift+sample:chop",
    on: "controlDown",
    control: "SAMPLE",
    shift: true,
    run: (s, _ev, ctx) => {
      const ref = s.selectedPad ?? { group: groupOf(ctx), pad: "." as PadKey };
      const source = `${ref.group}${ref.pad}`;
      return {
        state: { ...s, mode: { kind: "CHOP" }, chop: { ...s.chop, source, group: null, live: null } },
        effects: [{ type: "sampleMode", on: false }, screen("CHP", "chopMode", source, 1500)],
      };
    },
  }),
  rule({
    // GROUP: chop the sample across that group's pads (§10.3, whats-new: any group).
    id: "chop:group",
    on: "groupDown",
    mode: "CHOP",
    shift: false,
    run: (s, ev) => chopInto(s, ev.group),
  }),
  rule({
    id: "chop:minusplus:slices",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    mode: "CHOP",
    priority: 30,
    run: (s, ev) => {
      const slices = clamp(s.chop.slices + (ev.control === "PLUS" ? 1 : -1), CHOP_MIN, CHOP_MAX);
      const next = { ...s, chop: { ...s.chop, slices } };
      if (next.chop.group) {
        const r = chopInto(next, next.chop.group);
        return {
          state: r.state,
          effects: [...r.effects, screen(String(slices), "chopSlices", String(slices), 1200)],
        };
      }
      return { state: next, effects: [screen(String(slices), "chopSlices", String(slices), 1200)] };
    },
  }),
  rule({
    // Hold GROUP + −/+: equal ↔ attack (§10.3).
    id: "chop:group+minusplus:mode",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    mode: "CHOP",
    when: (s) => heldGroups(s).length > 0,
    priority: 40,
    run: (s) => {
      const mode: ChopMode = s.chop.mode === "equal" ? "attack" : "equal";
      const g = heldGroups(s)[0] ?? s.chop.group ?? "A";
      const r = chopInto({ ...s, chop: { ...s.chop, mode } }, g);
      return {
        state: r.state,
        effects: [
          ...r.effects,
          screen(
            mode === "equal" ? "EqL" : "Atk",
            mode === "equal" ? "chopModeEqual" : "chopModeAttack",
            undefined,
            1200,
          ),
        ],
      };
    },
  }),
  rule({
    // Pads in CHOP = live chop (§10.3): the first press starts the source sample, each press
    // marks a cut at its time. Pattern playback is not needed. No source yet: hear the pad.
    // 近似: right after a GROUP chop (stopped), a pad hears / selects its slice for X / Y
    // instead, so editing an equal / attack chop does not re-chop it.
    id: "chop:pad",
    on: "padDown",
    mode: "CHOP",
    priority: 10,
    run: (s, ev, ctx) => {
      const source = s.chop.source;
      const group = s.chop.group ?? groupOf(ctx);
      if (!source || (!ctx.playing && s.chop.group !== null && !s.chop.live)) {
        return { state: s, effects: [{ type: "auditionLocal", group, pad: ev.pad, velocity: ev.velocity }] };
      }
      const live = s.chop.live ?? { t0: ctx.now, cuts: [] };
      const cuts = [
        ...live.cuts.filter((c) => c.pad !== ev.pad),
        { pad: ev.pad, ms: Math.max(0, ctx.now - live.t0) },
      ];
      const effects: PanelEffect[] = [
        { type: "chopLive", source, group, cuts: [...cuts] },
        screen(`L${cuts.length}`, "chopLive", String(cuts.length), 900),
      ];
      if (!s.chop.live) {
        const [sg, ...rest] = source;
        effects.unshift({
          type: "auditionLocal",
          group: sg as GroupId,
          pad: rest.join("") as PadKey,
          velocity: 100,
        });
      }
      return { state: { ...s, chop: { ...s.chop, group, live: { t0: live.t0, cuts } } }, effects };
    },
  }),
  ...(["x", "y"] as const).map((knob) =>
    rule({
      id: `chop:knob-${knob}`,
      on: "knobSet",
      knob,
      mode: "CHOP",
      run: (s, ev, ctx) => {
        const label = chopPadLabel(s, ctx);
        return {
          state: s,
          effects: [
            { type: "chopAdjust", label, edge: knob === "x" ? "start" : "end", value: ev.value },
            screen(
              String(ev.value),
              "chopEdge",
              `${label} ${knob === "x" ? "start" : "end"} ${(ev.value / 10).toFixed(1)}%`,
            ),
          ],
        };
      },
    }),
  ),
];

/** The slice pad X / Y edit in CHOP: the last pad pressed in the chopped group. */
export function chopPadLabel(s: PanelState, ctx: PanelContext): string {
  const group = s.chop.group ?? groupOf(ctx);
  const pad = s.selectedPad && s.selectedPad.group === group ? s.selectedPad.pad : PAD_ORDER[0];
  return `${group}${pad}`;
}

// ─── Exports ──────────────────────────────────────────────────────────────────────────

type KnobFn = (s: PanelState, ctx: PanelContext) => KnobBinding | null;
const b = (label: P6KnobLabel, value: number, approx = true): KnobBinding => ({
  label,
  min: 0,
  max: 100,
  value,
  pixelsPerUnit: 2,
  approx,
});

export const P6_KNOB_BINDINGS: Partial<Record<ModeKind, Partial<Record<KnobId, KnobFn>>>> = {
  FX: {
    x: (s) => b(FX_LABELS[s.fxEffect][0], s.fxParams[s.fxEffect][0]),
    y: (s) => b(FX_LABELS[s.fxEffect][1], s.fxParams[s.fxEffect][1]),
  },
  OUTPUT: { x: (s) => b("outputDrive", s.outDrive), y: (s) => b("outputSpeed", s.outSpeed) },
  SIDECHAIN: {
    x: (s) => b("sidechainLength", s.sidechain.length),
    y: (s) => b("sidechainShape", s.sidechain.shape),
  },
  SAMPLE: { x: (s) => b("sampleLevel", s.sampleLevel), y: (s) => b("sampleThreshold", s.sampleThreshold) },
  CHOP: {
    x: (s, ctx) => {
      const slice = ctx.chopSlice?.(chopPadLabel(s, ctx));
      return slice
        ? {
            label: "chopStart",
            min: 0,
            max: 1000,
            value: slice.start,
            pixelsPerUnit: s.knobShift ? 2 : 0.5,
            approx: true,
          }
        : null;
    },
    y: (s, ctx) => {
      const slice = ctx.chopSlice?.(chopPadLabel(s, ctx));
      return slice
        ? {
            label: "chopEnd",
            min: 0,
            max: 1000,
            value: slice.end,
            pixelsPerUnit: s.knobShift ? 2 : 0.5,
            approx: true,
          }
        : null;
    },
  },
};

export const P6_RULES: PanelRule[] = [...fxRules, ...outputRules, ...sampleRules, ...chopRules];

type TimerHandler = (s: PanelState, id: string, ctx: PanelContext) => PanelResult;

export const P6_TIMERS: Record<string, TimerHandler> = {
  sampleEnd: (s) => {
    const sampling = s.sampling;
    if (!sampling?.handsFree) return { state: s, effects: [] };
    return {
      state: { ...s, sampling: null, resampleBars: null },
      effects: [
        { type: "sampleStop", label: sampling.label },
        screen("StP", "sampleStopped", sampling.label, 1200),
      ],
    };
  },
};

type ReleaseHook = (before: PanelState, s: PanelState, event: PanelEvent, ctx: PanelContext) => PanelResult;

export const P6_RELEASE_HOOKS: ReleaseHook[] = [
  (_before, s, event, ctx) => {
    const effects: PanelEffect[] = [];
    let next = s;
    // Punch-in pad released (or FX released) → that effect stops.
    if (event.type === "padUp" && s.punches.some((p) => p.pad === event.pad)) {
      const punches = s.punches.filter((p) => p.pad !== event.pad);
      next = { ...next, punches };
      effects.push({ type: "punchFx", punches: [...punches] });
      if (punches.length === 0) effects.push(screen("---", "punchOff", undefined, 500));
    }
    if (event.type === "controlUp" && event.control === "FX") {
      if (next.punches.length > 0) {
        next = { ...next, punches: [] };
        effects.push({ type: "punchFx", punches: [] });
      }
      if (next.fxSolo.length > 0) {
        next = { ...next, fxSolo: [] };
        effects.push({ type: "fxSolo", groups: [] }, screen("---", "soloOff", undefined, 600));
      }
    }
    // Sample mode: releasing the pad ends a held take; a short tap on a pad with a take plays it.
    if (
      event.type === "padUp" &&
      next.sampling &&
      !next.sampling.handsFree &&
      next.sampling.pad === event.pad
    ) {
      const sampling = next.sampling;
      next = { ...next, sampling: null };
      if (ctx.now - sampling.at < SAMPLE_TAP_MS && ctx.hasLocalSample?.(sampling.label)) {
        effects.push(
          { type: "sampleCancel" },
          { type: "auditionLocal", group: sampling.group, pad: sampling.pad, velocity: 100 },
        );
      } else {
        effects.push({ type: "sampleStop", label: sampling.label });
      }
    }
    // Tempo match ends when SAMPLE or TEMPO is let go.
    if (
      next.tempoMatch &&
      event.type === "controlUp" &&
      (event.control === "SAMPLE" || event.control === "TEMPO")
    ) {
      next = { ...next, tempoMatch: false };
      effects.push({ type: "tempoMatch", action: "stop" });
    }
    // Leaving sample mode (any other mode) turns the lamp off; a held take keeps going until released.
    return { state: next, effects };
  },
];

/** Punch-in mapping for UI / tests. */
export { PUNCH_FX };
