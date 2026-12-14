/**
 * FADER parameters (manual §4.5, §9.4) and how they map onto Studio's browser sound.
 *
 * The 12 names and their pad positions follow `FADER_PARAMS` in
 * `packages/hardware/src/ep133-unit.tsx` (same order; a test keeps them in sync). The manual
 * text only says the names are printed above the pads → names, pad positions, screen codes,
 * default positions and value curves are 推定（待實機核對）(audit §三 #1, #2).
 *
 * Pure: no React, no audio. `Ep133Unit` turns {@link groupMix} into `BrowserSynth.setGroupMix`.
 */
import type { GroupId, PadKey } from "@ep133/core/device";

export const FADER_PARAM_COUNT = 12;

export const FADER_PARAM_NAMES = [
  "LEVEL",
  "PITCH",
  "TIME",
  "LPF",
  "HPF",
  "→FX",
  "ATK",
  "REL",
  "PAN",
  "TUNE",
  "VEL",
  "MOD",
] as const;

/** 3-character screen codes (推定). */
export const FADER_PARAM_CODES = [
  "LVL",
  "PTC",
  "TIM",
  "LPF",
  "HPF",
  "FXS",
  "ATK",
  "REL",
  "PAN",
  "TUN",
  "VEL",
  "MOD",
] as const;

/** Pad under each parameter name (推定, see file header). */
export const FADER_PARAM_PADS: readonly PadKey[] = [
  "7",
  "8",
  "9",
  "4",
  "5",
  "6",
  "1",
  "2",
  "3",
  ".",
  "0",
  "Enter",
];

export const PARAM = {
  LEVEL: 0,
  PITCH: 1,
  TIME: 2,
  LPF: 3,
  HPF: 4,
  FX: 5,
  ATK: 6,
  REL: 7,
  PAN: 8,
  TUNE: 9,
  VEL: 10,
  MOD: 11,
} as const;

/**
 * Default ("virtual") fader position per parameter, 0–100 (推定). Chosen so the default
 * leaves the sound unchanged: level at unity, pitch / pan / tune / release centred, filters open.
 */
export const FADER_DEFAULTS: readonly number[] = [80, 50, 50, 100, 0, 0, 0, 50, 50, 50, 100, 0];

/** How a parameter reaches Studio's sound. */
export type FaderSupport =
  /** Web Audio does what the parameter says. */
  | "audio"
  /** Applied to the browser synth, but only approximately (近似). */
  | "approx"
  /** Kept and shown on the screen only (近似): FX lands in P6, TIME / MOD have no audio path. */
  | "stored";

export const FADER_SUPPORT: readonly FaderSupport[] = [
  "audio", // LEVEL
  "audio", // PITCH
  "stored", // TIME
  "audio", // LPF
  "audio", // HPF
  "stored", // →FX (P6 wires the FX engine)
  "approx", // ATK
  "approx", // REL
  "audio", // PAN
  "approx", // TUNE
  "approx", // VEL
  "stored", // MOD
];

export const FADER_VALUE_MIN = 0;
export const FADER_VALUE_MAX = 100;
/** GROUP + fader: project volume per group (0–100, 推定 default 100). */
export const GROUP_VOLUME_DEFAULT = 100;

export function padParam(pad: PadKey): number {
  return FADER_PARAM_PADS.indexOf(pad);
}

export function defaultFaderValues(): number[] {
  return [...FADER_DEFAULTS];
}

export function initialFaderValues(): Record<GroupId, readonly number[]> {
  return {
    A: defaultFaderValues(),
    B: defaultFaderValues(),
    C: defaultFaderValues(),
    D: defaultFaderValues(),
  };
}

/** What `BrowserSynth` applies to every voice of one group. */
export interface GroupMix {
  /** Linear gain (level × project volume). */
  gain: number;
  /** −1 … +1. */
  pan: number;
  lpfHz: number;
  hpfHz: number;
  /** PITCH (±12 semitones) + TUNE (±1 semitone). */
  semitones: number;
  /** VEL: scales the hit velocity (近似). */
  velocityScale: number;
  /** ATK: attack ramp in seconds (近似: applied to the browser synth envelope). */
  attack: number;
  /** REL: multiplies the voice's decay (近似). */
  releaseScale: number;
}

export const NEUTRAL_MIX: GroupMix = {
  gain: 1,
  pan: 0,
  lpfHz: 20000,
  hpfHz: 20,
  semitones: 0,
  velocityScale: 1,
  attack: 0,
  releaseScale: 1,
};

const at = (values: readonly number[], i: number) => values[i] ?? FADER_DEFAULTS[i] ?? 0;
/** 0–100 → 20 Hz … 20 kHz, logarithmic. */
export const faderHz = (v: number) => 20 * 1000 ** (Math.max(0, Math.min(100, v)) / 100);

export function groupMix(values: readonly number[], groupVolume = GROUP_VOLUME_DEFAULT): GroupMix {
  const level = at(values, PARAM.LEVEL);
  return {
    gain: (level / (FADER_DEFAULTS[PARAM.LEVEL] ?? 80)) * (groupVolume / 100),
    pan: (at(values, PARAM.PAN) - 50) / 50,
    lpfHz: faderHz(at(values, PARAM.LPF)),
    hpfHz: faderHz(at(values, PARAM.HPF)),
    semitones: Math.round(((at(values, PARAM.PITCH) - 50) / 50) * 12) + (at(values, PARAM.TUNE) - 50) / 50,
    velocityScale: at(values, PARAM.VEL) / 100,
    attack: (at(values, PARAM.ATK) / 100) ** 2 * 0.5,
    releaseScale: 2 ** ((at(values, PARAM.REL) - 50) / 25),
  };
}

/** Screen text for a parameter value: PITCH / PAN / TUNE are centred (−50…+50), others 0–100. */
export function faderValueText(param: number, value: number): string {
  if (param === PARAM.PITCH) {
    const st = Math.round(((value - 50) / 50) * 12);
    return st > 0 ? `+${st}` : String(st);
  }
  if (param === PARAM.PAN || param === PARAM.TUNE) {
    const c = value - 50;
    return c > 0 ? `+${c}` : String(c);
  }
  return String(value);
}
