import { dialQuadrantLit } from "@ep133/hardware/screen";
import { describe, expect, it } from "vitest";

const ORDER = ["#F05424", "#E52817", "#BC487D", "#5394B5"]; // BL, TL, TR, BR
const litCount = (level: number) => ORDER.filter((fill) => dialQuadrantLit(fill, level)).length;

describe("X/Y level ring", () => {
  it("lights one quadrant per 25 %", () => {
    expect(litCount(0)).toBe(0);
    expect(litCount(0.01)).toBe(1);
    expect(litCount(0.25)).toBe(1);
    expect(litCount(0.5)).toBe(2);
    expect(litCount(0.74)).toBe(3);
    expect(litCount(1)).toBe(4);
  });

  it("fills in the knob's sweep: bottom-left first, bottom-right last", () => {
    expect(dialQuadrantLit("#F05424", 0.2)).toBe(true);
    expect(dialQuadrantLit("#E52817", 0.2)).toBe(false);
    expect(dialQuadrantLit("#5394B5", 0.9)).toBe(true);
    expect(dialQuadrantLit("#5394B5", 0.7)).toBe(false);
  });

  it("leaves unknown paths lit", () => {
    expect(dialQuadrantLit("#fff", 0)).toBe(true);
  });
});
