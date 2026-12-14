/**
 * Per-pad sound parameters edited from the panel (manual §8.1 AMP/PTC, §8.2 sound edit).
 *
 * Values live in the panel machine (`PanelState.soundParams`, keyed by pad label "A1") and
 * reach the browser synth as {@link PadVoice} through `Ep133Unit` — local audio only, never a
 * connected unit. 近似 throughout: the manual names the parameters but not their ranges, so
 * every range below is 推定 (待實機核對); time-stretch is playback-rate based (the pitch moves
 * with the tempo, unlike the unit's stretch).
 *
 * Pure: no audio, no stores.
 */
import { STORAGE_PREFIX } from "@/domain/storage";
import type { PlayMode } from "./panel-machine";

export interface SoundParams {
  /** SOUND mode X — amplitude 0–100 (推定 default 100). */
  amp: number;
  /** SOUND mode Y — pitch in semitones −12…+12 (推定). */
  pitch: number;
  /** Sound edit page 1 (sound): X play mode, Y pan −50…+50 (0 = centre). */
  playMode: PlayMode;
  pan: number;
  /** Page 2 (trim): start 0–99 % of the sample, length 1–100 % of what follows. */
  trimStart: number;
  trimLength: number;
  /** Page 3 (envelope): attack 0–100 (0–1 s), release 0–100 (100 = the whole sample). */
  attack: number;
  release: number;
  /** Page 4 (time): stretch mode; `sampleBpm` (BPM mode) and `bars` (BAR mode). */
  timeMode: TimeMode;
  sampleBpm: number;
  bars: number;
  /** Page 5 (midi): channel 1–16, root note (MIDI 0–127, 60 = C3 推定). */
  midiChannel: number;
  rootNote: number;
  /** Page 6 (mute group): this pad is in its group's mute group. */
  muteGroup: boolean;
}

export type TimeMode = "off" | "bpm" | "bar" | "rev";
export const TIME_MODES: readonly TimeMode[] = ["off", "bpm", "bar", "rev"];
export const PLAY_MODES: readonly PlayMode[] = ["oneshot", "key", "legato"];

export const DEFAULT_SOUND_PARAMS: SoundParams = {
  amp: 100,
  pitch: 0,
  playMode: "oneshot",
  pan: 0,
  trimStart: 0,
  trimLength: 100,
  attack: 0,
  release: 100,
  timeMode: "off",
  sampleBpm: 120,
  bars: 1,
  midiChannel: 1,
  rootNote: 60,
  muteGroup: false,
};

export const AMP_MAX = 100;
export const PITCH_RANGE = 12;
export const PAN_RANGE = 50;
export const BARS_MAX = 16;

/** Sound edit pages in −/+ order (§8.2.1–§8.2.6) and their screen codes (推定). */
export const SOUND_EDIT_PAGES = ["sound", "trim", "envelope", "time", "midi", "mute"] as const;
export type SoundEditPage = (typeof SOUND_EDIT_PAGES)[number];
export const SOUND_EDIT_CODES: Record<SoundEditPage, string> = {
  sound: "Snd",
  trim: "trI",
  envelope: "EnV",
  time: "tIM",
  midi: "MId",
  mute: "MUt",
};

export function paramsOf(all: Readonly<Record<string, SoundParams>>, label: string): SoundParams {
  return all[label] ?? DEFAULT_SOUND_PARAMS;
}

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
/** MIDI note → "C3" style (60 = C3, the convention used by KEYS in P3). */
export function noteName(note: number): string {
  return `${NOTE_NAMES[((note % 12) + 12) % 12]}${Math.floor(note / 12) - 2}`;
}

/** What the browser synth needs to play a pad with these parameters. */
export interface PadVoice {
  /** Linear gain multiplier (AMP 100 = 1). */
  gain: number;
  semitones: number;
  /** −1…1 */
  pan: number;
  /** Fractions of the buffer. */
  trimStart: number;
  trimLength: number;
  attackSec: number;
  /** Fraction of the (trimmed) sample that plays before the fade (1 = all). */
  releaseFraction: number;
  reverse: boolean;
  /** BPM mode: play at projectBpm / sampleBpm. */
  stretchBpm: number | null;
  /** BAR mode: fit the trimmed sample into this many bars. */
  stretchBars: number | null;
  /** oneshot / legato: a new hit cuts this pad's previous voice; legato resumes its position. */
  mono: boolean;
  legato: boolean;
  /** Pads sharing a key cut each other (mute group, §8.2.6). */
  chokeKey: string | null;
}

export function padVoice(label: string, p: SoundParams): PadVoice {
  return {
    gain: p.amp / AMP_MAX,
    semitones: p.pitch,
    pan: p.pan / PAN_RANGE,
    trimStart: p.trimStart / 100,
    trimLength: p.trimLength / 100,
    attackSec: p.attack / 100,
    releaseFraction: Math.max(0.01, p.release / 100),
    reverse: p.timeMode === "rev",
    stretchBpm: p.timeMode === "bpm" ? p.sampleBpm : null,
    stretchBars: p.timeMode === "bar" ? p.bars : null,
    mono: p.playMode !== "key",
    legato: p.playMode === "legato",
    chokeKey: p.muteGroup ? `mute:${label[0] ?? "A"}` : null,
  };
}

/** True when the parameters differ from the defaults (nothing to send to the synth otherwise). */
export function isDefault(p: SoundParams): boolean {
  return (Object.keys(DEFAULT_SOUND_PARAMS) as (keyof SoundParams)[]).every(
    (k) => p[k] === DEFAULT_SOUND_PARAMS[k],
  );
}

/** Saved sound edits (hold SHIFT + SOUND 2 s) live in this browser (近似: not on a unit). */
export const SOUND_PARAMS_STORAGE_KEY = `${STORAGE_PREFIX}panelSoundParams`;

export function loadSoundParams(): Record<string, SoundParams> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(SOUND_PARAMS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<SoundParams>>;
    const out: Record<string, SoundParams> = {};
    for (const [label, value] of Object.entries(parsed)) {
      if (value && typeof value === "object") out[label] = { ...DEFAULT_SOUND_PARAMS, ...value };
    }
    return out;
  } catch {
    return {};
  }
}

export function saveSoundParams(all: Readonly<Record<string, SoundParams>>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_PARAMS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Storage blocked: the edit stays for this session only.
  }
}
