/**
 * EP-133 K.O. II panel state machine — pure, framework-free.
 *
 * The real unit gives every control a different meaning depending on the current mode
 * (MAIN / SOUND / TEMPO / TIMING / FX / SAMPLE …) and on which other controls are being
 * held at the same time (manual §4.3, §4.6). This module owns that logic so the React
 * panel (`Ep133Unit`) only translates DOM input into {@link PanelEvent}s and executes the
 * returned {@link PanelEffect}s against the stores / audio.
 *
 *   dispatch(state, event, ctx) → { state, effects }
 *
 * - `state` is immutable; `dispatch` never mutates its input.
 * - `ctx` carries the outside world the machine may read but does not own (bpm, grid,
 *   swing, playing, clock). It is read-only.
 * - Effects are plain data. The machine never touches a device: there is deliberately no
 *   effect that sends MIDI/SysEx or writes to hardware.
 *
 * ── Hold model ────────────────────────────────────────────────────────────────────────
 * Every control/pad/group that is physically down is in `state.held` with its input
 * source (pointer | keyboard | click). Any other input arriving while something is held
 * marks the held entries `combo = true`. On release, an entry whose `combo` is still
 * false was a plain click, so the control's *click* meaning runs (e.g. KEYS toggles,
 * SHIFT latches for the mouse). A `click` source is a synthetic down+up (keyboard
 * activation of a focused button, tests) — `Ep133Unit` sends both events back to back.
 *
 * SHIFT: effective shift = held || latched. A mouse click on SHIFT (down+up with nothing
 * in between) latches it (近似: a mouse cannot hold SHIFT while clicking another key).
 * A keyboard-bound SHIFT is a true hold and never latches. Every discrete press (control,
 * pad, group) and every knob grab made while the latch is set consumes it (audit A21).
 *
 * ── Extension pattern (P2–P7) ─────────────────────────────────────────────────────────
 * Behaviour lives in {@link PANEL_RULES}: a flat list of {@link PanelRule}s. For each
 * event the machine collects the rules whose `on`, `control`/`pad`/`group`, `mode`,
 * `held` and `shift` constraints all match, and runs the most specific one (more held
 * controls > shift constraint > mode constraint > `priority`). To add a combo:
 *
 *   PANEL_RULES.push(defineRule({
 *     id: "record+minusplus:length",          // unique, used in tests/debug
 *     on: "controlDown", control: ["MINUS", "PLUS"],
 *     held: ["RECORD"],                       // RECORD must be held
 *     run: (s, ev, ctx) => ({ state: …, effects: [ … ] }),
 *   }));
 *
 * or better, put a phase's rules in their own module exporting `PanelRule[]` and add it
 * to `PANEL_RULES` below. Digit entry ("hold X + number pads") is generic: add a
 * {@link DigitEntrySpec} to {@link DIGIT_ENTRY} keyed by the owning control; knob meaning
 * per mode goes into {@link KNOB_BINDINGS}. New modes: extend {@link PanelMode}.
 *
 * Added in P2 (see `p2-rules.ts`, which only type-imports this file):
 * - `when: (state, ctx, shift) => boolean` on a rule — any state predicate (record state,
 *   playing, held pads/groups); counts +15 specificity.
 * - Timers: a rule returns `{type:"timer", id, ms}`; `Ep133Unit` owns the setTimeout and
 *   dispatches `{type:"timer", id}` back, handled by `P2_TIMERS[id.split(":")[0]]`
 *   (hold-until-TRK, count-in, −/+ auto-repeat). `cancelTimer` cancels by id.
 * - Release hooks (`P2_RELEASE_HOOKS`) run on every pad/group/control release.
 * - `HeldEntry.shifted`: a pad/group press that consumed SHIFT (hold pad + SHIFT + C/D, nudge).
 *
 * Added in P3 (see `p3-rules.ts`, type-only import of this file as well):
 * - KEYS state (`keys`, `keysSource`, `keysOctave`/`keysRoot`/`keysScale`) and
 *   `selectedPad` (last pad pressed outside KEYS mode — set in `padDown`).
 * - `keysKnobBinding` overrides {@link KNOB_BINDINGS} while KEYS is held (X = key, Y = scale).
 * - Note repeat (`noteRepeat` momentary, `repeatLatched`, `arpIndex`) runs on the
 *   `noteRepeat` timer. `ctx.group` = the panel's current group; `ctx.playModeOf` is the
 *   play-mode hook for the arpeggio (P5 sound edit fills it; absent = every sound oneshot).
 * - Effects `auditionKeys` (pitched local playback) and an optional `group` on
 *   `auditionPad` / `writePad` / `clearPadTrack` (KEYS source or a latched repeat may sit in
 *   another group than the one shown).
 *
 * Added in P4 (see `p4-rules.ts`, `fader-params.ts`, `fader-automation.ts`):
 * - Events `faderGrab` (counts as a combo input, consumes the SHIFT latch) and `faderSet`
 *   (rules can match `on: "faderSet"`). State `faderValues` / `groupVolume` / `faderReset` /
 *   `faderEraseLive`; `faderAssign` is now live (hold FADER + pad). `faderTarget()` says what
 *   the fader currently moves (param / group project volume / FX send).
 * - `ctx.automatedParams(group)` (automation lives outside the machine, per pattern) and
 *   `ctx.fxMode`. Effects `faderHints`, `recordAutomation`, `clearAutomation`.
 * - `controlUp.cancel`: the end of a mouse sticky hold (Ep133Unit, long-press ≥ 400 ms);
 *   without a combo in between it is dropped instead of running the click meaning.
 *
 * Added in P5 (see `p5-rules.ts`, `sound-bank.ts`, `sound-edit.ts`):
 * - Modes `SONG` (song list editor), `TIMESIG` (MAIN + TEMPO), `LOOP`; `SOUND` / `SOUND_EDIT`
 *   are live (SOUND no longer goes through `legacyPress`).
 * - State {@link P5State} (per-pad `soundParams`, sound clipboard, scene / song position,
 *   time signatures, local project slot, loop region / capture) spread into `PanelState`.
 * - `ctx.sounds` (numbered sample bank + what each pad plays), `ctx.deviceConnected`,
 *   `ctx.scenes` (Song page sections), `ctx.playheadStep`.
 * - `DigitEntrySpec.enter`: ENTER with nothing typed (hold MAIN + ENTER = song editor).
 *   `DIGIT_ENTRY` has SOUND (sound number) and MAIN (project 1–9 / scene 01–99).
 * - Effects `auditionLocal`, `assignSound`, `setSoundParams`, `saveSounds`, `switchProject`,
 *   `selectScene`, `commitScene`, `deleteScene`, `songAddScene` / `songChangeScene` /
 *   `songCut` / `songInsert`. None of them reaches a device.
 *
 * Added in P6 (see `p6-rules.ts`, `audio/fx-engine.ts`, `audio/panel-sampler.ts`):
 * - Modes `OUTPUT` (SHIFT + FX), `SIDECHAIN` (then +), `CHOP` (SHIFT + SAMPLE); `FX` and
 *   `SAMPLE` are live (no more `legacyPress`).
 * - State {@link P6State} (FX effect / params, punch-ins, solo, output compressor, sidechain,
 *   sample source / level / threshold / take, chop settings, tempo match).
 * - `ctx.hasLocalSample`, `ctx.chopSlice` (Unit-owned local takes / slices).
 * - Effects `fxSelect`, `punchFx`, `fxSolo`, `outputComp`, `sidechain`, `sampleMode`,
 *   `sampleStart` / `sampleStop` / `sampleCancel`, `tempoMatch`, `chop` / `chopLive` /
 *   `chopAdjust`. Browser audio / local pad samples only — never a device.
 */
import type { GroupId, PadKey } from "@ep133/core/device";
import { GROUP_VOLUME_DEFAULT, initialFaderValues } from "./fader-params";
import { P2_RELEASE_HOOKS, P2_RULES, P2_TIMERS } from "./p2-rules";
import {
  DEFAULT_KEYS_SETTINGS,
  keysKnobBinding,
  P3_RELEASE_HOOKS,
  P3_RULES,
  P3_TIMERS,
  type PadRef,
  type RepeatEntry,
} from "./p3-rules";
import { type FaderEraseLive, type FaderReset, P4_RELEASE_HOOKS, P4_RULES, P4_TIMERS } from "./p4-rules";
import {
  INITIAL_P5_STATE,
  MAIN_DIGIT_ENTRY,
  P5_KNOB_BINDINGS,
  P5_RELEASE_HOOKS,
  P5_RULES,
  P5_TIMERS,
  type P5State,
  SOUND_DIGIT_ENTRY,
} from "./p5-rules";
import {
  INITIAL_P6_STATE,
  P6_KNOB_BINDINGS,
  P6_RELEASE_HOOKS,
  P6_RULES,
  P6_TIMERS,
  type P6Effect,
  type P6KnobLabel,
  type P6State,
  type P6StatusKey,
} from "./p6-rules";
import { INITIAL_SYSTEM_STATE, SYSTEM_RULES, type SystemState } from "./p8-system";
import type { SoundBankView } from "./sound-bank";
import type { SoundParams } from "./sound-edit";
import { STEPS_PER_BAR, stepDisplay } from "./steps";

// ─── Types ────────────────────────────────────────────────────────────────────────────

export type PanelControl =
  | "PLAY"
  | "RECORD"
  | "PLUS"
  | "MINUS"
  | "SHIFT"
  | "ERASE"
  | "MAIN"
  | "SOUND"
  | "TEMPO"
  | "FADER"
  | "KEYS"
  | "TIMING"
  | "SAMPLE"
  | "FX";

export type InputSource = "pointer" | "keyboard" | "click";

export type HeldId = `fn:${PanelControl}` | `pad:${PadKey}` | `group:${GroupId}`;

export interface HeldEntry {
  source: InputSource;
  /** Another input happened while this was held → its release is not a plain click. */
  combo: boolean;
  /** SHIFT only: the latch was already set when this press started. */
  wasLatched?: boolean;
  /** Pads/groups: SHIFT was active (and consumed) when this press started (P2 nudge / pad copy). */
  shifted?: boolean;
}

export type PanelMode =
  | { kind: "MAIN" }
  | { kind: "SOUND" }
  | { kind: "SOUND_EDIT"; page: number }
  | { kind: "TEMPO" }
  | { kind: "TIMING" }
  /** SHIFT + TIMING (§10.4.2). */
  | { kind: "TIMING_CORRECT" }
  | { kind: "FX" }
  | { kind: "SAMPLE" }
  | { kind: "SYSTEM" }
  /** Hold MAIN + ENTER: song list editor (§8.3.1). */
  | { kind: "SONG" }
  /** MAIN + TEMPO: time signature of the current scene (§8.4.1). */
  | { kind: "TIMESIG" }
  /** SHIFT + TEMPO captured a loop (§10.5). */
  | { kind: "LOOP" }
  /** SHIFT + FX: master compressor (§11.9). */
  | { kind: "OUTPUT" }
  /** SHIFT + FX → +: sidechain (§11.9.1). */
  | { kind: "SIDECHAIN" }
  /** SHIFT + SAMPLE (§10.3). */
  | { kind: "CHOP" };

export type ModeKind = PanelMode["kind"];

export interface DigitEntry {
  /** The held control that owns this entry (see {@link DIGIT_ENTRY}). */
  owner: PanelControl;
  buffer: string;
}

export interface PanelState extends P5State, P6State, SystemState {
  mode: PanelMode;
  /** KEYS overlay (manual §9.3); orthogonal to `mode`. */
  keys: boolean;
  held: Readonly<Partial<Record<HeldId, HeldEntry>>>;
  shiftLatched: boolean;
  entry: DigitEntry | null;
  /** Step cursor placeholder for P2 (§9.2): index into the pattern, 16 steps per bar. */
  stepCursor: number;
  /** Per-group fader parameter: index into `fader-params` (FADER_PARAMS order), §9.4. */
  faderAssign: Readonly<Record<GroupId, number>>;
  // ── P4 (FADER) ──
  /** Per group, the 12 fader parameter values (0–100). */
  faderValues: Readonly<Record<GroupId, readonly number[]>>;
  /** Hold GROUP + fader: project volume per group (0–100, not automated, §9.4). */
  groupVolume: Readonly<Record<GroupId, number>>;
  /** SHIFT + FADER reset waiting to be undone (RES → SET). */
  faderReset: FaderReset | null;
  /** ERASE + FADER while playing. */
  faderEraseLive: FaderEraseLive | null;
  /** Timestamps (ms) of recent TEMPO presses, for tap tempo. */
  tempoTaps: readonly number[];
  /** TEMPO mode Y — metronome volume. Placeholder: no metronome in Studio yet (推定 0–100). */
  metronomeVolume: number;
  /** MAIN mode X — input gain. 近似: shown on screen only, Studio has no audio input path. */
  inputGain: number;
  /** MAIN mode Y — internal FX send level. Placeholder until P6 (推定 0–100). */
  fxSend: number;
  /** TIMING mode −/+ — quantize (true) / free time (false). 近似: recording stays on the grid. */
  quantize: boolean;
  /** RECORD flow (§9.1): armed → (count-in) → recording. */
  record: RecordState;
  /** Beats of the count-in still to click (only while `record === "countIn"`). */
  countInLeft: number;
  /** RECORD → −/+ edits the pattern length until a pad / PLAY is pressed (推定). */
  lengthEdit: boolean;
  /** RECORD → ERASE → +: overwrite recording (§9.1). */
  overwrite: boolean;
  /** RECORD → ERASE clicked: the next + turns overwrite on. */
  overwritePending: boolean;
  /** Pads held with ERASE while playing: their notes are erased as the playhead passes (§9.6). */
  eraseLive: readonly PadKey[];
  /** SHIFT + C presses in a row (1 = bar, 2 = pattern, §9.5) and when the last one was. */
  copyPresses: number;
  lastCopyAt: number;
  /** SHIFT was active when the current knob drag began (SHIFT + X/Y on a step, §9.2). */
  knobShift: boolean;
  /** −/+ auto-repeat while held (step cursor). */
  repeat: { control: "MINUS" | "PLUS"; shift: boolean } | null;
  /** Hold GROUP + number pads: the pattern number being typed. */
  patternEntry: string;
  // ── P3 (KEYS / note repeat / arpeggio) ──
  /** Last pad pressed outside KEYS mode: the sound KEYS will play (§9.3). */
  selectedPad: PadRef | null;
  /** The sound spread over the 12 pads while KEYS mode is on. */
  keysSource: PadRef | null;
  /** KEYS octave 1–5 (推定), root 0–11, index into SCALES. Kept per session (近似). */
  keysOctave: number;
  keysRoot: number;
  keysScale: number;
  /** KEYS mode ERASE + pad while playing: the KEYS sound's notes are erased as they pass. */
  keysEraseLive: boolean;
  /** Hold TIMING + pad(s): momentary note repeat, in press order (arpeggio order). */
  noteRepeat: readonly RepeatEntry[];
  /** TIMING → SHIFT + pad: latched note repeats. */
  repeatLatched: readonly RepeatEntry[];
  /** Next arpeggio position. */
  arpIndex: number;
}

export type RecordState = "off" | "armed" | "countIn" | "recording";

export interface PanelContext {
  now: number;
  bpm: number;
  grid: string;
  swing: number;
  playing: boolean;
  loop: boolean;
  /** Pattern length in steps (default 16). */
  steps?: number;
  /** Steps per bar at the pattern's grid (default 16). */
  stepsPerBar?: number;
  /** Longest pattern Studio can store, in bars (default 99). */
  maxBars?: number;
  /** The editor has something to undo. */
  canUndo?: boolean;
  /** The step under the cursor: velocity level 1–9 and length in steps of its first hit. */
  stepInfo?: { level: number | null; length: number | null };
  /** The group the panel currently shows (default A). */
  group?: GroupId;
  /** Play mode of a pad's sound (P5 hook). Absent = oneshot (Studio has no play-mode field). */
  playModeOf?: (padLabel: string) => PlayMode;
  /** P4: fader parameters of a group that have automation in the current pattern. */
  automatedParams?: (group: GroupId) => number[];
  /** P4: the panel is in FX mode (FX key active) — the fader is the group's FX send. */
  fxMode?: boolean;
  /** P5: numbered sample bank and the sound each pad plays (local synth). */
  sounds?: SoundBankView;
  /** P5: a unit is connected — local-only changes say the unit's kit / project is unchanged. */
  deviceConnected?: boolean;
  /** P5: scenes = the Song page's sections (近似). */
  scenes?: { count: number };
  /** P5: the step under the playhead while playing. */
  playheadStep?: number;
  /** P6: the pad has a take recorded on the panel (local sample). */
  hasLocalSample?: (label: string) => boolean;
  /** P6: start / end (‰ of the chopped source) of a slice pad, or null. */
  chopSlice?: (label: string) => { start: number; end: number } | null;
}

export type PlayMode = "oneshot" | "legato" | "key";

export type KnobId = "x" | "y";

export type PanelEvent =
  | { type: "controlDown"; control: PanelControl; source: InputSource }
  /**
   * `cancel`: the end of a mouse sticky hold (P4 item 0). A plain sticky press with nothing
   * pressed meanwhile is dropped (no click meaning); after a combo it releases normally.
   */
  | { type: "controlUp"; control: PanelControl; source?: InputSource; cancel?: boolean }
  | { type: "padDown"; pad: PadKey; velocity: number; source: InputSource }
  | { type: "padUp"; pad: PadKey }
  | { type: "groupDown"; group: GroupId; source: InputSource }
  | { type: "groupUp"; group: GroupId }
  /** Start of a knob drag: counts as an input for combos and consumes the SHIFT latch. */
  | { type: "knobGrab"; knob: KnobId }
  /** Absolute knob value inside the range {@link knobBinding} returned for the grab. */
  | { type: "knobSet"; knob: KnobId; value: number }
  /** Release every held control (window blur, unmount). */
  | { type: "releaseAll" }
  /** A `timer` effect fired (`Ep133Unit` owns the actual setTimeout). */
  | { type: "timer"; id: string }
  /** Start of a fader drag / key step: counts as an input for combos, consumes the SHIFT latch. */
  | { type: "faderGrab" }
  /** Absolute fader position 0–100 (P4). */
  | { type: "faderSet"; value: number };

/** Keys into `messages.ep133.panel.status`; `{v}` in the text is replaced by `value`. */
export type PanelStatusKey =
  | "mainMode"
  | "tempoMode"
  | "timingMode"
  | "bpm"
  | "bpmEntry"
  | "bpmEntryApprox"
  | "bpmEntryInvalid"
  | "tapTempo"
  | "metronome"
  | "inputGain"
  | "fxSend"
  | "grid"
  | "swing"
  | "swingInactive"
  | "quantize"
  | "freeTime"
  | "stepCursor"
  | "loopOn"
  | "loopOff"
  | "shiftLatched"
  | "notYet"
  | P2StatusKey
  | P3StatusKey
  | P4StatusKey
  | P5StatusKey
  | P6StatusKey;

/** Status keys added by the P5 rules (SOUND / sound edit / MAIN scenes / song / LOOP). */
export type P5StatusKey =
  | "soundMode"
  | "soundEditPage"
  | "soundPad"
  | "soundAmp"
  | "soundPitch"
  | "soundBankEmpty"
  | "soundEntry"
  | "soundEntryInvalid"
  | "soundAssigned"
  | "soundAssignedLocal"
  | "soundName"
  | "muteGroup"
  | "soundPlayMode"
  | "soundPan"
  | "soundTrimStart"
  | "soundTrimLength"
  | "soundAttack"
  | "soundRelease"
  | "soundTimeMode"
  | "soundTimeBpm"
  | "soundTimeBars"
  | "soundMidiChannel"
  | "soundRootNote"
  | "soundSaved"
  | "soundCropApprox"
  | "soundCopyPad"
  | "soundCopyGroup"
  | "soundClipEmpty"
  | "soundPaste"
  | "soundPasteLocal"
  | "mainEntry"
  | "projectLocal"
  | "projectLocalConnected"
  | "projectInvalid"
  | "sceneNone"
  | "sceneSelected"
  | "sceneInvalid"
  | "sceneMissing"
  | "sceneCommitted"
  | "eraseSceneHold"
  | "sceneCleared"
  | "sceneDeleted"
  | "songEditor"
  | "songPosition"
  | "songChanged"
  | "songAdded"
  | "songCut"
  | "songInsert"
  | "timeSig"
  | "loopCapture"
  | "loopRegion"
  | "loopExitNextBar";

/** Status keys added by the P4 rules (FADER / automation) and the sticky mouse hold. */
export type P4StatusKey =
  | "stickyHold"
  | "faderShow"
  | "faderParamPicked"
  | "faderValue"
  | "faderValueApprox"
  | "faderValueStored"
  | "faderFxSend"
  | "groupVolume"
  | "faderReset"
  | "faderSet"
  | "faderResetPlaying"
  | "automationRecorded"
  | "automationEraseHold"
  | "automationErased"
  | "automationDeleted"
  | "automationErasingLive"
  | "automationParamErased"
  | "masterVolume";

/** Status keys added by the P2 rules (record / step / erase / SHIFT+GROUP / timing correct). */
export type P2StatusKey =
  | "recordArmed"
  | "recordOff"
  | "countIn"
  | "recording"
  | "recordStopped"
  | "patternLength"
  | "patternLengthCapped"
  | "duplicated"
  | "duplicateTooLong"
  | "overwriteOn"
  | "overwriteOff"
  | "overwriteHint"
  | "eraseHint"
  | "eraseHold"
  | "erasingLive"
  | "trackCleared"
  | "patternCleared"
  | "soundDeleteHold"
  | "soundLocalCleared"
  | "systemApprox"
  | "systemMenu"
  | "systemOpen"
  | "systemEntry"
  | "systemSet"
  | "systemUnknown"
  | "systemLeft"
  | "newPattern"
  | "undo"
  | "undoEmpty"
  | "copyBar"
  | "copyPattern"
  | "copyPad"
  | "paste"
  | "pastePad"
  | "stepWritten"
  | "nudge"
  | "stepVelocity"
  | "stepLength"
  | "stepEmpty"
  | "timingCorrect"
  | "quantizePad"
  | "trackShift"
  | "playFromStart"
  | "patternEntry"
  | "patternSelected"
  | "patternNone";

/** Status keys added by the P3 rules (KEYS / note repeat / arpeggio). */
export type P3StatusKey =
  | "keysOn"
  | "keysOff"
  | "keysOctave"
  | "keysKey"
  | "keysScale"
  | "keysNote"
  | "keysRecordApprox"
  | "keysEraseApprox"
  | "noteRepeat"
  | "noteRepeatLatched"
  | "noteRepeatUnlatched"
  | "arpeggio";

export type PanelEffect =
  | { type: "screen"; display: string; status: PanelStatusKey; value?: string; holdMs?: number }
  | { type: "setBpm"; bpm: number }
  | { type: "setSwing"; swing: number }
  | { type: "setGrid"; grid: string }
  | { type: "setLoop"; on: boolean }
  /** `group` omitted = the current group. */
  /**
   * Play a pad. Local browser synth only, unless `device` is set: that is reserved for the
   * pre-existing direct pad press (`pad:audition`), which keeps its old route (the `audition`
   * command when a unit is connected). Every panel behaviour added later (note repeat, latch,
   * record-mode pads, timing correct, sampling) leaves `device` unset, so it never reaches a
   * connected unit.
   */
  | { type: "auditionPad"; pad: PadKey; velocity: number; group?: GroupId; device?: true }
  /**
   * KEYS mode (§9.3): play the sound of `group`+`pad` shifted by `semitones` (`key` = the pad
   * pressed, `note` = its MIDI note). Local browser audio only — never sent to a unit.
   */
  | {
      type: "auditionKeys";
      group: GroupId;
      pad: PadKey;
      key: PadKey;
      note: number;
      semitones: number;
      velocity: number;
    }
  | { type: "selectGroup"; group: GroupId }
  // ── P2 (record / step / erase / SHIFT+GROUP / timing correct) ──
  /** Start (`play`), stop, or restart from the pattern start. */
  | { type: "transport"; action: "play" | "stop" | "restart" }
  /** One metronome click (count-in). `accent` = first beat. Local audio only. */
  | { type: "metronomeClick"; accent: boolean; volume: number }
  /** Ask `Ep133Unit` to send `{type:"timer", id}` back after `ms` (same id replaces). */
  | { type: "timer"; id: string; ms: number }
  | { type: "cancelTimer"; id: string }
  /** Write a hit for `pad` of the current group at a step, or at the playhead. */
  | { type: "writePad"; pad: PadKey; velocity: number; step: number | "playhead"; group?: GroupId }
  | { type: "setLength"; bars: number }
  | { type: "duplicateDouble" }
  | { type: "clearPadTrack"; pad: PadKey; group?: GroupId }
  | { type: "clearPattern" }
  | { type: "copy"; scope: "bar" | "pattern" | "pad"; bar: number; pad?: PadKey }
  | { type: "paste"; bar: number; pad?: PadKey }
  | { type: "undo" }
  | { type: "newPattern" }
  | { type: "nudge"; pad: PadKey; step: number; delta: number }
  | { type: "stepVelocity"; step: number; level: number }
  | { type: "stepLength"; step: number; length: number }
  | { type: "shiftTrack"; pad: PadKey; delta: number }
  /** ERASE + SOUND (§9.6, 近似): drop the pad's local sample only (never the unit, never a file). */
  | { type: "clearLocalSample"; label: string }
  /** Hold GROUP + −/+ (`delta`) or + digits (`index`, 1-based): load a saved pattern. */
  | { type: "selectPattern"; delta?: number; index?: number }
  // ── P4 (FADER) ──
  /** Hold FADER: blink `pads` (automated parameters), mark `current`; empty = clear. */
  | { type: "faderHints"; group: GroupId; pads: PadKey[]; current: PadKey | null }
  /** RECORD + fader: one automation point (`playhead` = the step under the playhead). */
  | { type: "recordAutomation"; group: GroupId; param: number; value: number; step: number | "playhead" }
  | { type: "clearAutomation"; group: GroupId; params: number[] | "all" }
  // ── P5 (SOUND / sound edit / scenes / song). Local only: none of these reaches a device. ──
  /** Play a pad on the browser synth only (SOUND mode: hear the local sound just picked). */
  | { type: "auditionLocal"; group: GroupId; pad: PadKey; velocity: number }
  /** Give pad `label` the bank sound `number` (browser synth pad sample; never the unit's kit). */
  | { type: "assignSound"; label: string; number: number }
  | { type: "setSoundParams"; label: string; params: SoundParams }
  /** Hold SHIFT + SOUND 2 s: store sound edits in this browser; `crop` = trim page (近似). */
  | { type: "saveSounds"; crop: boolean }
  /** Hold MAIN + pad 1–9: switch the local project slot (近似; never the unit's project). */
  | { type: "switchProject"; project: number }
  | { type: "selectScene"; index: number }
  /** SHIFT + MAIN: save the pattern, duplicate scene `index` after itself (-1 = first scene). */
  | { type: "commitScene"; index: number }
  /** ERASE + MAIN: delete the scene, or clear it when it is the only one. */
  | { type: "deleteScene"; index: number; clear: boolean }
  | { type: "songAddScene"; position: number }
  | { type: "songChangeScene"; position: number; delta: number }
  | { type: "songCut"; position: number }
  | { type: "songInsert"; position: number }
  /**
   * Behaviour not yet migrated into the machine: `Ep133Unit` runs its pre-existing
   * handler for `control` (`shifted` = SHIFT was active and has been consumed).
   * Later phases replace these with specific effects, one control at a time.
   */
  | { type: "legacyPress"; control: PanelControl; shifted: boolean }
  // ── P6 (FX / output / sidechain / SAMPLE / CHOP / tempo match) — local audio only ──
  | P6Effect;

export interface PanelResult {
  state: PanelState;
  effects: PanelEffect[];
}

// ─── Constants ────────────────────────────────────────────────────────────────────────

/** TIMING note intervals (manual §4.7: 8 values incl. triplets). */
export const GRID_CYCLE = ["1/1", "1/2", "1/4", "1/8", "1/8T", "1/16", "1/16T", "1/32"] as const;
/** Swing only applies at these intervals (manual §10.4). */
export const SWING_GRIDS: readonly string[] = ["1/8", "1/16"];

/** Knob range in TEMPO mode (manual §8.4). */
export const TEMPO_KNOB_MIN = 60;
export const TEMPO_KNOB_MAX = 180;
/** Typed BPM range (manual §8.4). */
export const TEMPO_ENTRY_MIN = 40;
export const TEMPO_ENTRY_MAX = 399;
/** What a Studio pattern can store (`@bpm` 40–240, whole numbers — pattern-parser). */
export const PATTERN_BPM_MIN = 40;
export const PATTERN_BPM_MAX = 240;
/** Swing range used by Studio patterns. Manual gives no range → 推定. */
export const SWING_MIN = 50;
export const SWING_MAX = 75;

/** Presses further apart than this start a new tap-tempo measurement. */
export const TAP_WINDOW_MS = 2000;
export const TAP_MAX_SAMPLES = 4;

export { STEPS_PER_BAR };

export function initialPanelState(): PanelState {
  return {
    mode: { kind: "MAIN" },
    keys: false,
    held: {},
    shiftLatched: false,
    entry: null,
    stepCursor: 0,
    faderAssign: { A: 0, B: 0, C: 0, D: 0 },
    faderValues: initialFaderValues(),
    groupVolume: {
      A: GROUP_VOLUME_DEFAULT,
      B: GROUP_VOLUME_DEFAULT,
      C: GROUP_VOLUME_DEFAULT,
      D: GROUP_VOLUME_DEFAULT,
    },
    faderReset: null,
    faderEraseLive: null,
    tempoTaps: [],
    metronomeVolume: 50,
    inputGain: 50,
    fxSend: 0,
    quantize: true,
    record: "off",
    countInLeft: 0,
    lengthEdit: false,
    overwrite: false,
    overwritePending: false,
    eraseLive: [],
    copyPresses: 0,
    lastCopyAt: 0,
    knobShift: false,
    repeat: null,
    patternEntry: "",
    selectedPad: null,
    keysSource: null,
    keysOctave: DEFAULT_KEYS_SETTINGS.octave,
    keysRoot: DEFAULT_KEYS_SETTINGS.root,
    keysScale: DEFAULT_KEYS_SETTINGS.scale,
    keysEraseLive: false,
    noteRepeat: [],
    repeatLatched: [],
    arpIndex: 0,
    ...INITIAL_P5_STATE,
    ...INITIAL_P6_STATE,
    fxParams: { ...INITIAL_P6_STATE.fxParams },
    ...INITIAL_SYSTEM_STATE,
  };
}

// ─── Queries ──────────────────────────────────────────────────────────────────────────

export const fnId = (c: PanelControl): HeldId => `fn:${c}`;
export const padId = (p: PadKey): HeldId => `pad:${p}`;
export const groupId = (g: GroupId): HeldId => `group:${g}`;

export function isHeld(state: PanelState, id: HeldId): boolean {
  return state.held[id] !== undefined;
}

export function isControlHeld(state: PanelState, control: PanelControl): boolean {
  return isHeld(state, fnId(control));
}

export function shiftActive(state: PanelState): boolean {
  return state.shiftLatched || isControlHeld(state, "SHIFT");
}

export function heldIds(state: PanelState): HeldId[] {
  return Object.keys(state.held) as HeldId[];
}

/** The 3-character code the screen shows when entering a mode (see checklist for sources). */
export function modeDisplay(state: PanelState, ctx: PanelContext): string {
  switch (state.mode.kind) {
    case "TEMPO":
      return formatBpm(ctx.bpm);
    case "TIMING":
      return gridDisplay(ctx.grid);
    default:
      return stepDisplay(state.stepCursor, ctx.stepsPerBar);
  }
}

export function formatBpm(bpm: number): string {
  return Number.isInteger(bpm) ? String(bpm) : bpm.toFixed(1);
}

/** "1/16T" → "16t" style code that fits the 3-digit segment display. 推定 (manual shows icons). */
export function gridDisplay(grid: string): string {
  return grid.replace("1/", "").replace("T", "t");
}

export { stepDisplay };

// ─── Knob bindings ────────────────────────────────────────────────────────────────────

export interface KnobBinding {
  /** What the knob controls in this mode — key into `messages.ep133.panel.knob`. */
  label: KnobLabel;
  min: number;
  max: number;
  value: number;
  /** Drag pixels per unit (bigger = slower). */
  pixelsPerUnit: number;
  /** 近似 / placeholder bindings are flagged so the UI can say so. */
  approx?: boolean;
}

export type KnobLabel =
  | "bpm"
  | "inputGain"
  | "fxSend"
  | "metronome"
  | "interval"
  | "swing"
  | "stepVelocity"
  | "stepLength"
  | "key"
  | "scale"
  | "soundAmp"
  | "soundPitch"
  | "soundPlayMode"
  | "soundPan"
  | "soundTrimStart"
  | "soundTrimLength"
  | "soundAttack"
  | "soundRelease"
  | "soundTimeMode"
  | "soundTimeBpm"
  | "soundTimeBars"
  | "soundMidiChannel"
  | "soundRootNote"
  | "loopStart"
  | "loopLength"
  | "timeSigNum"
  | "timeSigDen"
  | P6KnobLabel;

type KnobBindingFn = (state: PanelState, ctx: PanelContext) => KnobBinding | null;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Per mode, per knob. Missing = the knob does nothing in that mode yet (later phase). */
export const KNOB_BINDINGS: Partial<Record<ModeKind, Partial<Record<KnobId, KnobBindingFn>>>> = {
  MAIN: {
    // SHIFT + X / Y on the selected step (§9.2) — 近似: 9 velocity levels, whole-step lengths.
    x: (s, ctx) =>
      s.knobShift && !ctx.playing
        ? {
            label: "stepVelocity",
            min: 1,
            max: 9,
            value: ctx.stepInfo?.level ?? 7,
            pixelsPerUnit: 10,
            approx: true,
          }
        : { label: "inputGain", min: 0, max: 100, value: s.inputGain, pixelsPerUnit: 2, approx: true },
    y: (s, ctx) =>
      s.knobShift && !ctx.playing
        ? {
            label: "stepLength",
            min: 1,
            max: ctx.stepsPerBar ?? STEPS_PER_BAR,
            value: ctx.stepInfo?.length ?? 1,
            pixelsPerUnit: 8,
            approx: true,
          }
        : { label: "fxSend", min: 0, max: 100, value: s.fxSend, pixelsPerUnit: 2, approx: true },
  },
  TEMPO: {
    x: (_s, ctx) => ({
      label: "bpm",
      min: TEMPO_KNOB_MIN,
      max: TEMPO_KNOB_MAX,
      value: clamp(Math.round(ctx.bpm), TEMPO_KNOB_MIN, TEMPO_KNOB_MAX),
      pixelsPerUnit: 2,
    }),
    y: (s) => ({
      label: "metronome",
      min: 0,
      max: 100,
      value: s.metronomeVolume,
      pixelsPerUnit: 2,
      approx: true,
    }),
  },
  TIMING: {
    x: (_s, ctx) => ({
      label: "interval",
      min: 0,
      max: GRID_CYCLE.length - 1,
      value: Math.max(0, GRID_CYCLE.indexOf(ctx.grid as (typeof GRID_CYCLE)[number])),
      pixelsPerUnit: 14,
    }),
    y: (_s, ctx) => ({
      label: "swing",
      min: SWING_MIN,
      max: SWING_MAX,
      value: clamp(Math.round(ctx.swing), SWING_MIN, SWING_MAX),
      pixelsPerUnit: 4,
    }),
  },
};

export function knobBinding(state: PanelState, ctx: PanelContext, knob: KnobId): KnobBinding | null {
  return (
    keysKnobBinding(state, knob) ??
    (KNOB_BINDINGS[state.mode.kind] ??
      P5_KNOB_BINDINGS[state.mode.kind] ??
      P6_KNOB_BINDINGS[state.mode.kind])?.[knob]?.(state, ctx) ??
    null
  );
}

// ─── Digit entry ──────────────────────────────────────────────────────────────────────

export interface DigitEntrySpec {
  /** Max characters kept in the buffer (incl. "."). */
  maxLength: number;
  allowDecimal: boolean;
  /** Called when the owner is released or ENTER is pressed with a non-empty buffer. */
  commit: (buffer: string, state: PanelState, ctx: PanelContext) => PanelEffect[];
  /** Screen text while typing. */
  preview: (buffer: string) => PanelEffect;
  /** ENTER pressed with nothing typed (P5: hold MAIN + ENTER = song editor). */
  enter?: (state: PanelState, ctx: PanelContext) => PanelResult;
}

/** Hold <owner> + number pads. P5 adds SOUND (sound number) and MAIN (project / scene). */
export const DIGIT_ENTRY: Partial<Record<PanelControl, DigitEntrySpec>> = {
  SOUND: SOUND_DIGIT_ENTRY,
  MAIN: MAIN_DIGIT_ENTRY,
  TEMPO: {
    maxLength: 5,
    allowDecimal: true,
    preview: (buffer) => ({
      type: "screen",
      display: buffer,
      status: "bpmEntry",
      value: buffer,
      holdMs: 1500,
    }),
    commit: (buffer) => {
      const typed = Number(buffer);
      if (!Number.isFinite(typed) || typed < TEMPO_ENTRY_MIN || typed > TEMPO_ENTRY_MAX) {
        return [{ type: "screen", display: "Err", status: "bpmEntryInvalid", value: buffer, holdMs: 1200 }];
      }
      // 近似: the manual allows 40–399 with decimals; a Studio pattern stores 40–240 whole BPM.
      const stored = clamp(Math.round(typed), PATTERN_BPM_MIN, PATTERN_BPM_MAX);
      const approx = stored !== typed;
      return [
        { type: "setBpm", bpm: stored },
        {
          type: "screen",
          display: String(stored),
          status: approx ? "bpmEntryApprox" : "bpm",
          value: approx ? `${buffer} → ${stored}` : String(stored),
          holdMs: 1200,
        },
      ];
    },
  },
};

const PAD_DIGIT: Partial<Record<PadKey, string>> = {
  "0": "0",
  "1": "1",
  "2": "2",
  "3": "3",
  "4": "4",
  "5": "5",
  "6": "6",
  "7": "7",
  "8": "8",
  "9": "9",
  ".": ".",
};

/** The held control (if any) that currently turns pads into a number pad. */
export function digitEntryOwner(state: PanelState): PanelControl | null {
  for (const id of heldIds(state)) {
    if (!id.startsWith("fn:")) continue;
    const control = id.slice(3) as PanelControl;
    if (DIGIT_ENTRY[control]) return control;
  }
  return null;
}

// ─── Rules ────────────────────────────────────────────────────────────────────────────

export type EventOf<T extends PanelEvent["type"]> = Extract<PanelEvent, { type: T }>;
export type RuleEventType = "controlDown" | "controlUp" | "padDown" | "groupDown" | "knobSet" | "faderSet";

export interface PanelRule<T extends RuleEventType = RuleEventType> {
  id: string;
  on: T;
  /** controlDown / controlUp: which control(s). */
  control?: PanelControl | readonly PanelControl[];
  /** padDown: which pad(s). */
  pad?: PadKey | readonly PadKey[];
  /** knobSet: which knob. */
  knob?: KnobId;
  /** Mode(s) in which the rule applies; omitted = any mode. */
  mode?: ModeKind | readonly ModeKind[];
  /** Controls that must be held (in addition to the event's own control). */
  held?: readonly PanelControl[];
  /** true = only with SHIFT active (and it gets consumed); false = only without. */
  shift?: boolean;
  /** controlUp only: true = only when the press was a plain click (no combo). */
  click?: boolean;
  /** Extra state predicate (P2: record state, playing, held pads…). Counts as specificity. */
  when?: (state: PanelState, ctx: PanelContext, shift: boolean) => boolean;
  priority?: number;
  run: (state: PanelState, event: EventOf<T>, ctx: PanelContext) => PanelResult;
}

/** Typed helper: infers the event type of `run` from `on`. Use it for every rule. */
export function defineRule<T extends RuleEventType>(rule: PanelRule<T>): PanelRule {
  return rule as unknown as PanelRule;
}

const asList = <T>(v: T | readonly T[] | undefined): readonly T[] | undefined =>
  v === undefined ? undefined : Array.isArray(v) ? (v as readonly T[]) : [v as T];

const screen = (display: string, status: PanelStatusKey, value?: string, holdMs?: number): PanelEffect => ({
  type: "screen",
  display,
  status,
  value,
  holdMs,
});

const withMode = (s: PanelState, mode: PanelMode): PanelState => ({ ...s, mode });

/** Control presses whose pre-existing behaviour is kept as-is for now (owner phase in comment). */
const LEGACY_ON_DOWN: readonly PanelControl[] = [];
/** Controls whose single-press meaning runs on release, so a hold can become a combo. */
const LEGACY_ON_CLICK: readonly PanelControl[] = [];

const coreRules: PanelRule[] = [
  // ── MAIN ──
  defineRule({
    id: "main:press",
    on: "controlDown",
    control: "MAIN",
    run: (s) => {
      const next = withMode(s, { kind: "MAIN" });
      return {
        state: next,
        effects: [
          { type: "legacyPress", control: "MAIN", shifted: false },
          screen(stepDisplay(next.stepCursor), "mainMode"),
        ],
      };
    },
  }),
  defineRule({
    id: "main:knob-x:input-gain",
    on: "knobSet",
    knob: "x",
    mode: "MAIN",
    run: (s, ev) => ({
      state: { ...s, inputGain: ev.value },
      effects: [screen(String(ev.value), "inputGain", String(ev.value))],
    }),
  }),
  defineRule({
    id: "main:knob-y:fx-send",
    on: "knobSet",
    knob: "y",
    mode: "MAIN",
    run: (s, ev) => ({
      state: { ...s, fxSend: ev.value },
      effects: [screen(String(ev.value), "fxSend", String(ev.value))],
    }),
  }),

  // ── TEMPO ──
  defineRule({
    id: "tempo:press",
    on: "controlDown",
    control: "TEMPO",
    run: (s, _ev, ctx) => {
      const recent = s.tempoTaps.filter((t) => ctx.now - t <= TAP_WINDOW_MS);
      const wasTempo = s.mode.kind === "TEMPO";
      // The first press only enters the mode; further presses in quick succession tap.
      const taps = wasTempo ? [...recent, ctx.now].slice(-(TAP_MAX_SAMPLES + 1)) : [ctx.now];
      const next: PanelState = { ...withMode(s, { kind: "TEMPO" }), tempoTaps: taps };
      if (taps.length >= 2) {
        const first = taps[0] ?? ctx.now;
        const last = taps[taps.length - 1] ?? ctx.now;
        const avg = (last - first) / (taps.length - 1);
        if (avg > 0) {
          const tapped = Math.round(60000 / avg);
          const stored = clamp(tapped, PATTERN_BPM_MIN, PATTERN_BPM_MAX);
          return {
            state: next,
            effects: [
              { type: "setBpm", bpm: stored },
              screen(String(stored), "tapTempo", String(stored), 1200),
            ],
          };
        }
      }
      return { state: next, effects: [screen(formatBpm(ctx.bpm), "tempoMode", undefined, 1200)] };
    },
  }),
  defineRule({
    id: "tempo:minusplus:bpm",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    mode: "TEMPO",
    run: (s, ev, ctx) => {
      const bpm = clamp(
        Math.round(ctx.bpm) + (ev.control === "PLUS" ? 1 : -1),
        PATTERN_BPM_MIN,
        PATTERN_BPM_MAX,
      );
      return { state: s, effects: [{ type: "setBpm", bpm }, screen(String(bpm), "bpm", String(bpm), 600)] };
    },
  }),
  defineRule({
    id: "tempo:knob-x:bpm",
    on: "knobSet",
    knob: "x",
    mode: "TEMPO",
    run: (s, ev) => ({
      state: s,
      effects: [{ type: "setBpm", bpm: ev.value }, screen(String(ev.value), "bpm", String(ev.value))],
    }),
  }),
  defineRule({
    id: "tempo:knob-y:metronome",
    on: "knobSet",
    knob: "y",
    mode: "TEMPO",
    run: (s, ev) => ({
      state: { ...s, metronomeVolume: ev.value },
      effects: [screen(String(ev.value), "metronome", String(ev.value))],
    }),
  }),

  // ── TIMING ──
  defineRule({
    id: "timing:press",
    on: "controlDown",
    control: "TIMING",
    run: (s, _ev, ctx) => ({
      state: withMode(s, { kind: "TIMING" }),
      effects: [screen(gridDisplay(ctx.grid), "timingMode", ctx.grid, 1200)],
    }),
  }),
  defineRule({
    id: "timing:knob-x:interval",
    on: "knobSet",
    knob: "x",
    mode: "TIMING",
    run: (s, ev) => {
      const grid = GRID_CYCLE[clamp(Math.round(ev.value), 0, GRID_CYCLE.length - 1)] ?? "1/16";
      return { state: s, effects: [{ type: "setGrid", grid }, screen(gridDisplay(grid), "grid", grid)] };
    },
  }),
  defineRule({
    id: "timing:knob-y:swing",
    on: "knobSet",
    knob: "y",
    mode: "TIMING",
    run: (s, ev, ctx) => {
      const active = SWING_GRIDS.includes(ctx.grid);
      return {
        state: s,
        effects: [
          { type: "setSwing", swing: ev.value },
          screen(String(ev.value), active ? "swing" : "swingInactive", String(ev.value)),
        ],
      };
    },
  }),
  defineRule({
    id: "timing:minusplus:quantize",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    mode: "TIMING",
    run: (s, ev) => {
      const quantize = ev.control === "MINUS";
      return {
        state: { ...s, quantize },
        effects: [screen(quantize ? "LoC" : "FrE", quantize ? "quantize" : "freeTime", undefined, 900)],
      };
    },
  }),

  // ── Fallbacks ──
  defineRule({
    id: "minusplus:not-yet",
    on: "controlDown",
    control: ["MINUS", "PLUS"],
    priority: -100,
    run: (s, ev) => ({ state: s, effects: [screen("---", "notYet", `${s.mode.kind} ${ev.control}`, 700)] }),
  }),
  defineRule({
    id: "legacy:on-down",
    on: "controlDown",
    control: LEGACY_ON_DOWN,
    priority: -50,
    run: (s, ev) => ({ state: s, effects: [{ type: "legacyPress", control: ev.control, shifted: false }] }),
  }),
  defineRule({
    id: "legacy:on-down:shifted",
    on: "controlDown",
    control: LEGACY_ON_DOWN,
    shift: true,
    priority: -50,
    run: (s, ev) => ({ state: s, effects: [{ type: "legacyPress", control: ev.control, shifted: true }] }),
  }),
  defineRule({
    id: "legacy:on-click",
    on: "controlUp",
    control: LEGACY_ON_CLICK,
    click: true,
    priority: -50,
    run: (s, ev) => ({
      state: s,
      effects: [{ type: "legacyPress", control: ev.control, shifted: false }],
    }),
  }),
  defineRule({
    id: "pad:audition",
    on: "padDown",
    priority: -100,
    run: (s, ev) => ({
      state: s,
      effects: [{ type: "auditionPad", pad: ev.pad, velocity: ev.velocity, device: true }],
    }),
  }),
  defineRule({
    id: "group:select",
    on: "groupDown",
    priority: -100,
    run: (s, ev) => ({ state: s, effects: [{ type: "selectGroup", group: ev.group }] }),
  }),
];

/**
 * All rules, in no particular order (selection is by specificity). Later phases append
 * their own rule modules here, e.g. `...recordRules` (P2), `...keysRules` (P3).
 */
export const PANEL_RULES: PanelRule[] = [
  ...coreRules,
  ...P2_RULES,
  ...P3_RULES,
  ...P4_RULES,
  ...P5_RULES,
  ...P6_RULES,
  ...SYSTEM_RULES,
];

const TIMERS = { ...P2_TIMERS, ...P3_TIMERS, ...P4_TIMERS, ...P5_TIMERS, ...P6_TIMERS };
const RELEASE_HOOKS = [
  ...P2_RELEASE_HOOKS,
  ...P3_RELEASE_HOOKS,
  ...P4_RELEASE_HOOKS,
  ...P5_RELEASE_HOOKS,
  ...P6_RELEASE_HOOKS,
];

function specificity(rule: PanelRule): number {
  return (
    (rule.held?.length ?? 0) * 100 +
    (rule.shift !== undefined ? 20 : 0) +
    (rule.click !== undefined ? 5 : 0) +
    (rule.mode !== undefined ? 10 : 0) +
    (rule.when !== undefined ? 15 : 0) +
    (rule.priority ?? 0)
  );
}

function ruleMatches(
  rule: PanelRule,
  state: PanelState,
  event: PanelEvent,
  shift: boolean,
  ctx: PanelContext,
): boolean {
  if (rule.on !== event.type) return false;
  if (event.type === "controlDown" || event.type === "controlUp") {
    const controls = asList(rule.control);
    if (controls && !controls.includes(event.control)) return false;
  }
  if (event.type === "padDown") {
    const pads = asList(rule.pad);
    if (pads && !pads.includes(event.pad)) return false;
  }
  if (event.type === "knobSet" && rule.knob && rule.knob !== event.knob) return false;
  const modes = asList(rule.mode);
  if (modes && !modes.includes(state.mode.kind)) return false;
  if (rule.shift !== undefined && rule.shift !== shift) return false;
  if (rule.held) {
    const own = event.type === "controlDown" || event.type === "controlUp" ? event.control : null;
    for (const c of rule.held) {
      if (c === own || !isControlHeld(state, c)) return false;
    }
  }
  if (rule.when && !rule.when(state, ctx, shift)) return false;
  return true;
}

/** Picks the most specific matching rule (exported for tests / debugging). */
export function findRule(
  state: PanelState,
  event: PanelEvent,
  rules: readonly PanelRule[] = PANEL_RULES,
  shift = shiftActive(state),
  ctx: PanelContext = DEFAULT_CONTEXT,
): PanelRule | null {
  let best: PanelRule | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const rule of rules) {
    if (!ruleMatches(rule, state, event, shift, ctx)) continue;
    const score = specificity(rule);
    if (score > bestScore) {
      best = rule;
      bestScore = score;
    }
  }
  return best;
}

/** Context used when a caller (tests, debugging) asks `findRule` without one. */
export const DEFAULT_CONTEXT: PanelContext = {
  now: 0,
  bpm: 120,
  grid: "1/16",
  swing: 50,
  playing: false,
  loop: true,
};

function runRule(state: PanelState, event: PanelEvent, ctx: PanelContext, shift: boolean): PanelResult {
  const rule = findRule(state, event, PANEL_RULES, shift, ctx);
  if (!rule) return { state, effects: [] };
  return (rule.run as (s: PanelState, e: PanelEvent, c: PanelContext) => PanelResult)(state, event, ctx);
}

// ─── Hold bookkeeping ─────────────────────────────────────────────────────────────────

/** Marks every currently held entry (except `except`) as part of a combo. */
function markCombo(state: PanelState, except?: HeldId): PanelState {
  let changed = false;
  const held: Partial<Record<HeldId, HeldEntry>> = {};
  for (const [id, entry] of Object.entries(state.held) as [HeldId, HeldEntry][]) {
    if (id !== except && !entry.combo) {
      held[id] = { ...entry, combo: true };
      changed = true;
    } else {
      held[id] = entry;
    }
  }
  return changed ? { ...state, held } : state;
}

function press(state: PanelState, id: HeldId, entry: HeldEntry): PanelState {
  const marked = markCombo(state, id);
  return { ...marked, held: { ...marked.held, [id]: entry } };
}

function release(state: PanelState, id: HeldId): PanelState {
  if (!state.held[id]) return state;
  const held = { ...state.held };
  delete held[id];
  return { ...state, held };
}

/** A discrete press consumes the SHIFT latch (A21). Returns whether SHIFT was active. */
function takeShift(state: PanelState): { state: PanelState; shift: boolean } {
  const shift = shiftActive(state);
  return { state: state.shiftLatched ? { ...state, shiftLatched: false } : state, shift };
}

// ─── Dispatch ─────────────────────────────────────────────────────────────────────────

export function dispatch(state: PanelState, event: PanelEvent, ctx: PanelContext): PanelResult {
  switch (event.type) {
    case "controlDown":
      return controlDown(state, event, ctx);
    case "controlUp":
      return controlUp(state, event, ctx);
    case "padDown":
      return padDown(state, event, ctx);
    case "padUp":
      return afterRelease(state, release(state, padId(event.pad)), event, ctx);
    case "groupDown": {
      const id = groupId(event.group);
      if (isHeld(state, id)) return { state, effects: [] };
      const taken = takeShift(state);
      const pressed = press(taken.state, id, { source: event.source, combo: false, shifted: taken.shift });
      return runRule(pressed, event, ctx, taken.shift);
    }
    case "groupUp":
      return afterRelease(state, release(state, groupId(event.group)), event, ctx);
    case "knobGrab": {
      const marked = { ...markCombo(state), knobShift: shiftActive(state) };
      return { state: marked.shiftLatched ? { ...marked, shiftLatched: false } : marked, effects: [] };
    }
    case "timer": {
      const handler = TIMERS[event.id.split(":")[0] ?? ""];
      return handler ? handler(state, event.id, ctx) : { state, effects: [] };
    }
    case "knobSet":
      return runRule(state, event, ctx, shiftActive(state));
    case "faderGrab": {
      const marked = markCombo(state);
      return { state: marked.shiftLatched ? { ...marked, shiftLatched: false } : marked, effects: [] };
    }
    case "faderSet":
      return runRule(state, event, ctx, shiftActive(state));
    case "releaseAll": {
      // Window blur / unmount: every note repeat (momentary or latched) stops too.
      let s: PanelState =
        state.noteRepeat.length > 0 || state.repeatLatched.length > 0
          ? { ...state, noteRepeat: [], repeatLatched: [], arpIndex: 0 }
          : state;
      const effects: PanelEffect[] = [{ type: "cancelTimer", id: "noteRepeat" }];
      for (const id of heldIds(state)) {
        if (id.startsWith("fn:")) {
          const r = controlUp(s, { type: "controlUp", control: id.slice(3) as PanelControl }, ctx, true);
          s = r.state;
          effects.push(...r.effects);
        } else {
          s = release(s, id);
        }
      }
      return { state: s, effects };
    }
  }
}

function controlDown(state: PanelState, event: EventOf<"controlDown">, ctx: PanelContext): PanelResult {
  const id = fnId(event.control);
  if (isHeld(state, id)) return { state, effects: [] }; // no auto-repeat retrigger

  if (event.control === "SHIFT") {
    const pressed = press(state, id, { source: event.source, combo: false, wasLatched: state.shiftLatched });
    return { state: pressed, effects: [] };
  }

  const taken = takeShift(state);
  const pressed = press(taken.state, id, { source: event.source, combo: false });
  // Starting a digit entry for this control.
  const withEntry = DIGIT_ENTRY[event.control] ? { ...pressed, entry: null } : pressed;
  return runRule(withEntry, event, ctx, taken.shift);
}

function controlUp(
  state: PanelState,
  event: EventOf<"controlUp">,
  ctx: PanelContext,
  cancelledArg = false,
): PanelResult {
  const id = fnId(event.control);
  const entry = state.held[id];
  if (!entry) return { state, effects: [] };
  const cancelled = cancelledArg || (event.cancel === true && !entry.combo);
  const released = afterRelease(state, release(state, id), event, ctx);
  let s = released.state;
  const effects: PanelEffect[] = [...released.effects];

  if (event.control === "SHIFT") {
    // Mouse click (or keyboard activation) with nothing in between → toggle the latch (近似).
    // A keyboard-bound SHIFT is a true hold and never latches.
    if (!entry.combo && !cancelled && entry.source !== "keyboard") {
      const latched = !entry.wasLatched;
      s = { ...s, shiftLatched: latched };
      if (latched) effects.push(screen("SHF", "shiftLatched", undefined, 900));
    }
    return { state: s, effects };
  }

  // Digit entry owned by this control commits on release.
  if (state.entry && state.entry.owner === event.control) {
    const spec = DIGIT_ENTRY[event.control];
    const buffer = state.entry.buffer;
    s = { ...s, entry: null };
    if (spec && buffer && !cancelled) effects.push(...spec.commit(buffer, s, ctx));
    return { state: s, effects };
  }

  if (cancelled) return { state: s, effects };
  const rule = findRule(state, event, PANEL_RULES, shiftActive(s), ctx);
  if (!rule || (rule.click === true && entry.combo)) return { state: s, effects };
  const r = (rule.run as (st: PanelState, e: PanelEvent, c: PanelContext) => PanelResult)(s, event, ctx);
  return { state: r.state, effects: [...effects, ...r.effects] };
}

function padDown(state: PanelState, event: EventOf<"padDown">, ctx: PanelContext): PanelResult {
  const id = padId(event.pad);
  if (isHeld(state, id)) return { state, effects: [] };

  const owner = digitEntryOwner(state);
  if (owner) {
    const spec = DIGIT_ENTRY[owner];
    const pressed = press(state, id, { source: event.source, combo: false });
    if (!spec) return { state: pressed, effects: [] };
    const current = state.entry?.owner === owner ? state.entry.buffer : "";
    if (event.pad === "Enter") {
      const s = { ...pressed, entry: null };
      if (!current && spec.enter) return spec.enter(s, ctx);
      return { state: s, effects: current ? spec.commit(current, s, ctx) : [] };
    }
    const ch = PAD_DIGIT[event.pad] ?? "";
    let buffer = current;
    if (ch === "." && (!spec.allowDecimal || buffer.includes("."))) {
      // ignore a second decimal point
    } else if (buffer.length < spec.maxLength) {
      buffer += ch;
    }
    return { state: { ...pressed, entry: { owner, buffer } }, effects: [spec.preview(buffer)] };
  }

  const taken = takeShift(state);
  const pressed = press(taken.state, id, { source: event.source, combo: false, shifted: taken.shift });
  // The pad becomes the selected sound KEYS will play (§9.3) — not while KEYS mode is on
  // (its pads are keys) nor while KEYS is held (that is transpose).
  const selected =
    pressed.keys || isControlHeld(pressed, "KEYS")
      ? pressed
      : { ...pressed, selectedPad: { group: ctx.group ?? "A", pad: event.pad } };
  return runRule(selected, event, ctx, taken.shift);
}

/** Lets P2 clean up holds (ERASE timers, live erase, −/+ repeat) when something is released. */
function afterRelease(
  before: PanelState,
  after: PanelState,
  event: PanelEvent,
  ctx: PanelContext,
): PanelResult {
  let result: PanelResult = { state: after, effects: [] };
  for (const hook of RELEASE_HOOKS) {
    const r = hook(before, result.state, event, ctx);
    result = { state: r.state, effects: [...result.effects, ...r.effects] };
  }
  return result;
}
