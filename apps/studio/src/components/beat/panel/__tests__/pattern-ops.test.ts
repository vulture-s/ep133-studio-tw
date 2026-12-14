import type { PatternModel } from "@ep133/core/model";
import { describe, expect, it } from "vitest";
import {
  barsOf,
  clearPadTrack,
  clearPattern,
  clearStep,
  copyBar,
  copyPadTrack,
  copyPattern,
  duplicateDouble,
  emptyPattern,
  maxBars,
  nudgeHit,
  pasteClip,
  setPatternBars,
  setStepLength,
  setStepVelocity,
  shiftTrack,
  stepLengthOf,
  stepVelocityLevel,
  writeHit,
} from "../pattern-ops";

const pad = (label: string, note: number) => ({ kind: "pad", label, note, channel: null });

function model(): PatternModel {
  return {
    bpm: 120,
    swing: 50,
    grid: "1/16",
    maps: {},
    tracks: [
      { name: "kick", symbols: [..."x...x...x...x..."], notes: "", target: pad("A0", 36) },
      { name: "snare", symbols: [..."....x.......x..."], notes: "", target: pad("A1", 37) },
    ],
  };
}
const str = (m: PatternModel, i: number) => m.tracks[i]?.symbols.join("") ?? "";

describe("pattern-ops (P2)", () => {
  it("writeHit writes at the given step and adds a track for a new pad", () => {
    const m = model();
    expect(writeHit(m, "A1", 2)).toBe(true);
    expect(str(m, 1)).toBe("..x.x.......x...");
    writeHit(m, "A5", 3, 127);
    expect(m.tracks).toHaveLength(3);
    expect(m.tracks[2]?.symbols[3]).toBe("X");
  });

  it("clearPadTrack (TRK) clears only that pad; clearPattern (PTN) clears all, keeps length", () => {
    const m = model();
    expect(clearPadTrack(m, "A0")).toBe(true);
    expect(str(m, 0)).toBe("................");
    expect(str(m, 1)).toBe("....x.......x...");
    expect(clearPadTrack(m, "A0")).toBe(false);
    expect(clearPattern(m)).toBe(true);
    expect(m.tracks.every((t) => t.symbols.length === 16 && t.symbols.every((s) => s === "."))).toBe(true);
  });

  it("clearStep erases one pad or every track at a step (live erase / overwrite)", () => {
    const m = model();
    expect(clearStep(m, 4, "A0")).toBe(true);
    expect(str(m, 0)).toBe("x.......x...x...");
    expect(str(m, 1)).toBe("....x.......x...");
    expect(clearStep(m, 12, null)).toBe(true);
    expect(str(m, 1)).toBe("....x...........");
    expect(clearStep(m, 1, null)).toBe(false);
  });

  it("setPatternBars appends empty bars / truncates, capped by Studio's 1024-step limit", () => {
    const m = model();
    setPatternBars(m, 3);
    expect(barsOf(m)).toBe(3);
    expect(str(m, 0)).toBe(`x...x...x...x...${".".repeat(32)}`);
    setPatternBars(m, 1);
    expect(str(m, 0)).toBe("x...x...x...x...");
    expect(maxBars(m)).toBe(64);
    expect(maxBars({ grid: "1/4" })).toBe(99);
    setPatternBars(m, 500);
    expect(barsOf(m)).toBe(64);
  });

  it("duplicateDouble copies the notes and doubles the length", () => {
    const m = model();
    expect(duplicateDouble(m)).toBe(true);
    expect(str(m, 1)).toBe("....x.......x.......x.......x...");
  });

  it("copy / paste: bar onto the cursor bar, pattern over the pattern, pad onto a pad", () => {
    const m = model();
    setPatternBars(m, 2);
    const bar = copyBar(m, 0);
    expect(pasteClip(m, bar, 1, null)).toBe(true);
    expect(str(m, 0)).toBe("x...x...x...x...x...x...x...x...");
    const whole = copyPattern(m);
    clearPattern(m);
    pasteClip(m, whole, 0, null);
    expect(str(m, 1)).toBe("....x.......x.......x.......x...");
    const kick = copyPadTrack(m, "A0");
    expect(kick).not.toBeNull();
    if (kick) pasteClip(m, kick, 0, "A1");
    expect(str(m, 1)).toBe(str(m, 0));
  });

  it("nudgeHit moves one hit a whole step (近似) and refuses an empty step", () => {
    const m = model();
    expect(nudgeHit(m, "A0", 4, 1)).toBe(5);
    expect(str(m, 0)).toBe("x....x..x...x...");
    expect(nudgeHit(m, "A0", 4, 1)).toBeNull();
  });

  it("setStepVelocity / setStepLength edit every hit at the step", () => {
    const m = model();
    expect(setStepVelocity(m, 4, 3)).toBe(true);
    expect(m.tracks[0]?.symbols[4]).toBe("3");
    expect(m.tracks[1]?.symbols[4]).toBe("3");
    expect(stepVelocityLevel(m, 4)).toBe(3);
    expect(setStepLength(m, 4, 3)).toBe(true);
    expect(str(m, 1)).toBe("....3--.....x...");
    expect(str(m, 0)).toBe("x...3--.x...x...");
    expect(stepLengthOf(m, 4)).toBe(3);
    // A hold stops at the next hit.
    setStepLength(m, 0, 16);
    expect(str(m, 0).slice(0, 5)).toBe("x---3");
    expect(stepVelocityLevel(m, 1)).toBeNull();
  });

  it("shiftTrack rotates one pad's track; emptyPattern leaves a blank one-bar pattern", () => {
    const m = model();
    expect(shiftTrack(m, "A1", 1)).toBe(true);
    expect(str(m, 1)).toBe(".....x.......x..");
    expect(shiftTrack(m, "A1", -2)).toBe(true);
    expect(str(m, 1)).toBe("...x.......x....");
    setPatternBars(m, 2);
    expect(emptyPattern(m)).toBe(true);
    expect(barsOf(m)).toBe(1);
    expect(m.tracks.map((t) => t.symbols.join(""))).toEqual(["................", "................"]);
  });
});
