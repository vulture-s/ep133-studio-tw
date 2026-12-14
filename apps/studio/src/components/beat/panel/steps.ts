/** Step-cursor helpers shared by the panel machine and its P2 rules (no runtime deps). */

export const STEPS_PER_BAR = 16;

/**
 * BAR.BEAT.STEP, 1-based (manual §8.3 shows 1.1.1). `stepsPerBar` follows the pattern's
 * grid (16 at 1/16, 8 at 1/8, 12 at 1/8T…); a beat is a quarter of a bar.
 */
export function stepDisplay(cursor: number, stepsPerBar: number = STEPS_PER_BAR): string {
  const perBar = Math.max(1, stepsPerBar);
  const perBeat = Math.max(1, Math.round(perBar / 4));
  const bar = Math.floor(cursor / perBar) + 1;
  const inBar = cursor % perBar;
  return `${bar}.${Math.floor(inBar / perBeat) + 1}.${(inBar % perBeat) + 1}`;
}
