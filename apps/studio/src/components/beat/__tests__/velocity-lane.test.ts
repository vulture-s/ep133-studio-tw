import { velocityOf } from "@ep133/core/model";
import { describe, expect, it } from "vitest";
import { symbolForVelocity } from "@/components/beat/StepGrid";

describe("velocity lane → step symbol", () => {
  it("keeps the letter symbols at their exact velocities", () => {
    expect(symbolForVelocity(100)).toBe("x");
    expect(symbolForVelocity(50)).toBe("o");
    expect(symbolForVelocity(127)).toBe("X");
  });

  it("snaps any 1–127 value to the nearest available velocity (softest step is 14)", () => {
    expect(symbolForVelocity(1)).toBe("1");
    for (let v = 14; v <= 127; v++) {
      const got = velocityOf(symbolForVelocity(v)) ?? 0;
      expect(Math.abs(got - v)).toBeLessThanOrEqual(7);
    }
  });

  it("is monotonic: dragging higher never makes a step softer", () => {
    let prev = 0;
    for (let v = 1; v <= 127; v++) {
      const got = velocityOf(symbolForVelocity(v)) ?? 0;
      expect(got).toBeGreaterThanOrEqual(prev);
      prev = got;
    }
  });
});
