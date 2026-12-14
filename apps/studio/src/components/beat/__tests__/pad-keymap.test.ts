import { describe, expect, it } from "vitest";
import { ACCENT_VELOCITY, NORMAL_VELOCITY, padForCode, resolvePadKey } from "@/components/beat/pad-keymap";

describe("pad keymap", () => {
  it("maps the numeric keypad 1:1 onto the EP-133 pad face", () => {
    const layout: Array<[string, string]> = [
      ["Numpad7", "7"],
      ["Numpad8", "8"],
      ["Numpad9", "9"],
      ["Numpad4", "4"],
      ["Numpad5", "5"],
      ["Numpad6", "6"],
      ["Numpad1", "1"],
      ["Numpad2", "2"],
      ["Numpad3", "3"],
      ["NumpadDecimal", "."],
      ["Numpad0", "0"],
      ["NumpadEnter", "Enter"],
    ];
    for (const [code, pad] of layout) {
      expect(resolvePadKey({ code, shiftKey: false })).toEqual({
        kind: "pad",
        pad,
        velocity: NORMAL_VELOCITY,
      });
    }
  });

  it("keeps the top digit row distinct from the keypad (Digit1 is pad 7, Numpad1 is pad 1)", () => {
    expect(resolvePadKey({ code: "Digit1", shiftKey: false })).toMatchObject({ pad: "7" });
    expect(resolvePadKey({ code: "Numpad1", shiftKey: false })).toMatchObject({ pad: "1" });
    expect(resolvePadKey({ code: "KeyC", shiftKey: false })).toMatchObject({ pad: "Enter" });
  });

  it("switches groups A–D from the keypad operators and the 4/R/F/V column", () => {
    expect(resolvePadKey({ code: "NumpadDivide", shiftKey: false })).toEqual({ kind: "group", group: "A" });
    expect(resolvePadKey({ code: "NumpadMultiply", shiftKey: false })).toEqual({ kind: "group", group: "B" });
    expect(resolvePadKey({ code: "NumpadSubtract", shiftKey: false })).toEqual({ kind: "group", group: "C" });
    expect(resolvePadKey({ code: "NumpadAdd", shiftKey: false })).toEqual({ kind: "group", group: "D" });
    expect(resolvePadKey({ code: "KeyV", shiftKey: false })).toEqual({ kind: "group", group: "D" });
  });

  it("plays an accent with Shift and ignores command chords", () => {
    expect(resolvePadKey({ code: "Numpad5", shiftKey: true })).toMatchObject({ velocity: ACCENT_VELOCITY });
    expect(resolvePadKey({ code: "KeyS", shiftKey: false, metaKey: true })).toBeNull();
    expect(resolvePadKey({ code: "KeyZ", shiftKey: false, ctrlKey: true })).toBeNull();
    expect(resolvePadKey({ code: "KeyL", shiftKey: false })).toBeNull();
    expect(padForCode("NumpadAdd")).toBeNull();
  });
});
