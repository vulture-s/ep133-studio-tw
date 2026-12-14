/**
 * Sound numbers for the panel's SOUND mode (manual §8.1).
 *
 * The unit numbers its samples by category: kicks 1–99, snares 100–199, hi-hats 200–299,
 * percussion 300–399, bass 400–499, melodic 500–599. Studio has no on-unit library, so the
 * panel numbers Studio's own sample catalog (`public/samples/cc0/catalog.json`) the same way:
 * each category starts at its hundred, in catalog order. 近似: the numbers and the sounds are
 * Studio's, not the unit's factory sounds; toms share the percussion hundred, winds/strings
 * share the melodic one, and FX get 600–699 (推定 — the manual lists no FX range).
 *
 * Pure: no audio, no stores. `Ep133Unit` builds the bank from the synth's catalog.
 */
import type { CatalogSample, SampleCategory } from "@/audio/sample-catalog";

/** First number of each category (manual §8.1 ranges; FX 推定). */
export const CATEGORY_BASE: Record<SampleCategory, number> = {
  kicks: 1,
  snares: 100,
  hats: 200,
  toms: 300,
  percussion: 300,
  bass: 400,
  keys: 500,
  winds_strings: 500,
  fx: 600,
};

/** Order in which categories that share a hundred are numbered. */
const CATEGORY_ORDER: readonly SampleCategory[] = [
  "kicks",
  "snares",
  "hats",
  "toms",
  "percussion",
  "bass",
  "keys",
  "winds_strings",
  "fx",
];

export const SOUND_NUMBER_MAX = 999;

export interface BankSound {
  number: number;
  id: string;
  name: string;
}

/** What the panel machine reads about sounds (passed in `PanelContext.sounds`). */
export interface SoundBankView {
  /** Every valid number, ascending. Empty while the catalog is still loading. */
  readonly numbers: readonly number[];
  nameOf: (n: number) => string | null;
  /** The number of the sound a pad (`"A1"`) plays now, or null (synth default / unknown). */
  numberOfPad: (label: string) => number | null;
}

export interface SoundBank {
  sounds: readonly BankSound[];
  byNumber: ReadonlyMap<number, BankSound>;
  byId: ReadonlyMap<string, BankSound>;
}

export function buildSoundBank(
  samples: readonly Pick<CatalogSample, "id" | "name" | "category">[],
): SoundBank {
  const sounds: BankSound[] = [];
  const next: Partial<Record<number, number>> = {};
  for (const category of CATEGORY_ORDER) {
    const base = CATEGORY_BASE[category];
    for (const sample of samples) {
      if (sample.category !== category) continue;
      const n = next[base] ?? base;
      // A category that overflows its hundred is cut off rather than spilling into the next.
      const limit = base === 1 ? 99 : base + 99;
      if (n > limit) continue;
      next[base] = n + 1;
      sounds.push({ number: n, id: sample.id, name: sample.name });
    }
  }
  sounds.sort((a, b) => a.number - b.number);
  return {
    sounds,
    byNumber: new Map(sounds.map((s) => [s.number, s])),
    byId: new Map(sounds.map((s) => [s.id, s])),
  };
}

export function bankView(bank: SoundBank, sampleOfPad: (label: string) => string | null): SoundBankView {
  const numbers = bank.sounds.map((s) => s.number);
  return {
    numbers,
    nameOf: (n) => bank.byNumber.get(n)?.name ?? null,
    numberOfPad: (label) => {
      const id = sampleOfPad(label);
      return id ? (bank.byId.get(id)?.number ?? null) : null;
    },
  };
}

/**
 * −/+ in SOUND mode: `delta` ±1 = the next existing number; ±10 (SHIFT) = jump ten and snap
 * to the closest existing number in that direction. Clamps at both ends.
 */
export function stepSoundNumber(
  numbers: readonly number[],
  current: number | null,
  delta: number,
): number | null {
  if (numbers.length === 0) return null;
  const first = numbers[0] ?? 1;
  const last = numbers[numbers.length - 1] ?? first;
  if (current === null) return delta > 0 ? first : last;
  if (Math.abs(delta) === 1) {
    if (delta > 0) return numbers.find((n) => n > current) ?? last;
    for (let i = numbers.length - 1; i >= 0; i--) {
      const n = numbers[i];
      if (n !== undefined && n < current) return n;
    }
    return first;
  }
  const target = current + delta;
  if (delta > 0) return numbers.find((n) => n >= target) ?? last;
  for (let i = numbers.length - 1; i >= 0; i--) {
    const n = numbers[i];
    if (n !== undefined && n <= target) return n;
  }
  return first;
}

/** Three-digit screen code for a sound number ("007"). */
export function soundDisplay(n: number | null): string {
  return n === null ? "---" : String(n).padStart(3, "0");
}
