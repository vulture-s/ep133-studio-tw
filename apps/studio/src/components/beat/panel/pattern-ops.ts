/**
 * Pure pattern edits behind the P2 panel combos (RECORD / ERASE / SHIFT+GROUP / timing
 * correct). Every function mutates the draft `PatternModel` it is given (the editor store
 * clones before calling) and returns whether anything changed, so `editModel` can skip a
 * no-op and keep the undo stack clean. Nothing here talks to a device.
 */
import { padToNote } from "@ep133/core/device";
import {
  addTrack,
  isHit,
  normaliseHolds,
  type PatternModel,
  patternLength,
  stepsPerBar,
  type TrackModel,
  velocityOf,
} from "@ep133/core/model";

/** koii-notation refuses patterns longer than this many steps (notation.rs "the limit is 1024"). */
export const MAX_PATTERN_STEPS = 1024;
/** Manual §9.1: a pattern is 1–99 bars. */
export const MANUAL_MAX_BARS = 99;

/** Longest pattern Studio can store at this grid (近似 when below the manual's 99 bars). */
export function maxBars(model: Pick<PatternModel, "grid">): number {
  return Math.max(1, Math.min(MANUAL_MAX_BARS, Math.floor(MAX_PATTERN_STEPS / stepsPerBar(model))));
}

export function barsOf(model: PatternModel): number {
  const bar = stepsPerBar(model);
  return Math.max(1, Math.ceil(Math.max(patternLength(model), bar) / bar));
}

/** The track a pad writes to (same matching as step recording has always used). */
export function findPadTrack(model: PatternModel, padLabel: string): TrackModel | undefined {
  const note = padToNote(padLabel);
  return model.tracks.find(
    (t) =>
      t.target?.label === padLabel ||
      (note >= 0 && t.target?.note === note) ||
      t.name.toUpperCase() === padLabel.toUpperCase(),
  );
}

function fullLength(model: PatternModel): number {
  return Math.max(1, patternLength(model) || stepsPerBar(model));
}

function padTo(track: TrackModel, length: number): void {
  while (track.symbols.length < length) track.symbols.push(".");
}

export function ensurePadTrack(model: PatternModel, padLabel: string): TrackModel | undefined {
  let track = findPadTrack(model, padLabel);
  if (!track) {
    addTrack(model, padLabel, false);
    track = model.tracks[model.tracks.length - 1];
  }
  if (track) padTo(track, fullLength(model));
  return track;
}

export function hitSymbol(velocity: number): string {
  return velocity >= 120 ? "X" : "x";
}

/** Writes one hit for `padLabel` at `step` (wrapped into the pattern). */
export function writeHit(model: PatternModel, padLabel: string, step: number, velocity = 100): boolean {
  const track = ensurePadTrack(model, padLabel);
  if (!track || track.symbols.length === 0) return false;
  const idx = ((step % track.symbols.length) + track.symbols.length) % track.symbols.length;
  track.symbols[idx] = hitSymbol(velocity);
  normaliseHolds(track.symbols);
  return true;
}

/** Clears every note of one pad in this pattern (ERASE + pad until TRK, §9.6). */
export function clearPadTrack(model: PatternModel, padLabel: string): boolean {
  const track = findPadTrack(model, padLabel);
  if (!track?.symbols.some((s) => s !== ".")) return false;
  track.symbols = track.symbols.map(() => ".");
  return true;
}

/** Clears the whole pattern but keeps its tracks, length, tempo (ERASE + GROUP until PTN). */
export function clearPattern(model: PatternModel): boolean {
  let changed = false;
  for (const track of model.tracks) {
    if (track.symbols.some((s) => s !== ".")) changed = true;
    track.symbols = track.symbols.map(() => ".");
  }
  return changed;
}

/** Clears the notes at one step — one pad's track, or every track when `padLabel` is null. */
export function clearStep(model: PatternModel, step: number, padLabel: string | null): boolean {
  const tracks = padLabel ? [findPadTrack(model, padLabel)].filter(Boolean) : model.tracks;
  let changed = false;
  for (const track of tracks as TrackModel[]) {
    if (track.symbols.length === 0) continue;
    const idx = step % track.symbols.length;
    const sym = track.symbols[idx];
    if (sym !== undefined && sym !== ".") {
      track.symbols[idx] = ".";
      // A hold that followed the erased hit has nothing to hold any more.
      normaliseHolds(track.symbols);
      changed = true;
    }
  }
  return changed;
}

/**
 * RECORD → −/+ (§9.1): sets the length in bars. Longer = empty bars appended (推定: the
 * manual only says "set the pattern length"; SHIFT + + is the duplicating variant).
 */
export function setPatternBars(model: PatternModel, bars: number): boolean {
  const bar = stepsPerBar(model);
  const target = Math.max(1, Math.min(maxBars(model), Math.round(bars))) * bar;
  const current = fullLength(model);
  if (target === current && model.tracks.every((t) => t.symbols.length === current)) return false;
  for (const track of model.tracks) {
    padTo(track, current);
    if (target > track.symbols.length) {
      padTo(track, target);
    } else {
      track.symbols = normaliseHolds(track.symbols.slice(0, target));
    }
  }
  return true;
}

/** RECORD → hold SHIFT + + (§9.1): duplicates the notes and doubles the length. */
export function duplicateDouble(model: PatternModel): boolean {
  const current = fullLength(model);
  if ((current * 2) / stepsPerBar(model) > maxBars(model)) return false;
  for (const track of model.tracks) {
    padTo(track, current);
    track.symbols = [...track.symbols, ...track.symbols];
  }
  return true;
}

export type PatternClip =
  | { kind: "bar"; bars: number; tracks: { name: string; symbols: string[] }[] }
  | { kind: "pattern"; tracks: { name: string; symbols: string[] }[] }
  | { kind: "pad"; symbols: string[] };

/** SHIFT + C once: the bar under the cursor (§9.5). */
export function copyBar(model: PatternModel, bar: number): PatternClip {
  const size = stepsPerBar(model);
  const start = bar * size;
  return {
    kind: "bar",
    bars: 1,
    tracks: model.tracks.map((t) => ({
      name: t.name,
      symbols: Array.from({ length: size }, (_, i) => t.symbols[start + i] ?? "."),
    })),
  };
}

/** SHIFT + C twice: the whole pattern (§9.5). */
export function copyPattern(model: PatternModel): PatternClip {
  const length = fullLength(model);
  return {
    kind: "pattern",
    tracks: model.tracks.map((t) => ({
      name: t.name,
      symbols: Array.from({ length }, (_, i) => t.symbols[i] ?? "."),
    })),
  };
}

/** Hold pad + SHIFT + C (§9.4, whats-new): one pad's notes in this pattern. */
export function copyPadTrack(model: PatternModel, padLabel: string): PatternClip | null {
  const track = findPadTrack(model, padLabel);
  if (!track) return null;
  return { kind: "pad", symbols: [...track.symbols] };
}

/**
 * SHIFT + D (§9.5) / hold pad + SHIFT + D. A bar clip lands on the bar under the cursor,
 * a pattern clip replaces the notes of every track (same track names; new names are
 * added), a pad clip replaces the notes of `padLabel`'s track (repeated/cut to length).
 */
export function pasteClip(
  model: PatternModel,
  clip: PatternClip,
  bar: number,
  padLabel: string | null,
): boolean {
  const length = fullLength(model);
  if (clip.kind === "pad") {
    if (!padLabel) return false;
    const track = ensurePadTrack(model, padLabel);
    if (!track) return false;
    track.symbols = normaliseHolds(
      Array.from({ length: track.symbols.length }, (_, i) => clip.symbols[i % clip.symbols.length] ?? "."),
    );
    return true;
  }
  for (const src of clip.tracks) {
    let track = model.tracks.find((t) => t.name === src.name);
    if (!track) {
      addTrack(model, src.name, false);
      track = model.tracks[model.tracks.length - 1];
      if (!track) continue;
      track.name = src.name;
    }
    padTo(track, length);
    if (clip.kind === "pattern") {
      track.symbols = Array.from({ length }, (_, i) => src.symbols[i % src.symbols.length] ?? ".");
    } else {
      const size = stepsPerBar(model);
      const start = (bar * size) % length;
      for (let i = 0; i < size && start + i < length; i++) track.symbols[start + i] = src.symbols[i] ?? ".";
    }
    normaliseHolds(track.symbols);
  }
  return true;
}

/**
 * SHIFT + pad + −/+ (§9.2 nudge). 近似: Studio has no ticks, so the hit at `step` moves one
 * whole step. Returns the new step, or null when there is no hit there or the target is taken.
 */
export function nudgeHit(model: PatternModel, padLabel: string, step: number, delta: number): number | null {
  const track = findPadTrack(model, padLabel);
  if (!track || track.symbols.length === 0) return null;
  const n = track.symbols.length;
  const from = ((step % n) + n) % n;
  const sym = track.symbols[from] ?? ".";
  if (!isHit(sym)) return null;
  const to = (((from + delta) % n) + n) % n;
  if (isHit(track.symbols[to] ?? ".")) return null;
  track.symbols[from] = ".";
  track.symbols[to] = sym;
  normaliseHolds(track.symbols);
  return to;
}

/** Hits at `step`, one per track, with their track. */
function hitsAt(model: PatternModel, step: number): TrackModel[] {
  return model.tracks.filter((t) => isHit(t.symbols[step] ?? "."));
}

/**
 * SHIFT + X on the selected step (§9.2): velocity of every hit at the step. 近似: Studio
 * stores 9 levels (`1`–`9` ≈ 14–127), not 0–127.
 */
export function setStepVelocity(model: PatternModel, step: number, level: number): boolean {
  const sym = String(Math.max(1, Math.min(9, Math.round(level))));
  let changed = false;
  for (const track of hitsAt(model, step)) {
    if (track.symbols[step] !== sym) {
      track.symbols[step] = sym;
      changed = true;
    }
  }
  return changed;
}

/** Velocity level 1–9 of the first hit at `step`, or null when the step is empty. */
export function stepVelocityLevel(model: PatternModel, step: number): number | null {
  const track = hitsAt(model, step)[0];
  const v = track ? velocityOf(track.symbols[step] ?? ".") : null;
  return v === null ? null : Math.max(1, Math.min(9, Math.round((v * 9) / 127)));
}

/**
 * SHIFT + Y on the selected step (§9.2): note length of every hit at the step. 近似: whole
 * steps (1 step … 1 bar) instead of 1 tick … 1 bar; a hold stops at the next hit.
 */
export function setStepLength(model: PatternModel, step: number, length: number): boolean {
  const max = stepsPerBar(model);
  const want = Math.max(1, Math.min(max, Math.round(length)));
  let changed = false;
  for (const track of hitsAt(model, step)) {
    const before = track.symbols.join("");
    let i = step + 1;
    while (i < track.symbols.length && track.symbols[i] === "-") {
      track.symbols[i] = ".";
      i++;
    }
    for (let k = 1; k < want && step + k < track.symbols.length; k++) {
      if (isHit(track.symbols[step + k] ?? ".")) break;
      track.symbols[step + k] = "-";
    }
    if (track.symbols.join("") !== before) changed = true;
  }
  return changed;
}

/** Current length (in steps) of the first hit at `step`, or null when the step is empty. */
export function stepLengthOf(model: PatternModel, step: number): number | null {
  const track = hitsAt(model, step)[0];
  if (!track) return null;
  let len = 1;
  while (track.symbols[step + len] === "-") len++;
  return len;
}

/** Timing correct + hold pad + −/+ (§10.4.2). 近似: the whole track rotates one step, not one tick. */
export function shiftTrack(model: PatternModel, padLabel: string, delta: number): boolean {
  const track = findPadTrack(model, padLabel);
  if (!track || track.symbols.length < 2 || !track.symbols.some(isHit)) return false;
  const n = track.symbols.length;
  const out = Array.from({ length: n }, (_, i) => track.symbols[(((i - delta) % n) + n) % n] ?? ".");
  track.symbols = normaliseHolds(out);
  return true;
}

/**
 * SHIFT + A (§8.3) finds the next empty pattern. 近似: Studio's panel edits one pattern, so
 * this replaces it with an empty one-bar pattern (same tracks, tempo, grid). Undo restores it.
 */
export function emptyPattern(model: PatternModel): boolean {
  const bar = stepsPerBar(model);
  const changed = model.tracks.some((t) => t.symbols.length !== bar || t.symbols.some((s) => s !== "."));
  for (const track of model.tracks) track.symbols = Array<string>(bar).fill(".");
  return changed;
}
