import type { PadKey } from "@ep133/core/device";
import { describe, expect, it } from "vitest";
import { SYSTEM_SETTINGS } from "../p8-system";
import {
  dispatch,
  initialPanelState,
  type PanelContext,
  type PanelControl,
  type PanelEffect,
  type PanelEvent,
  type PanelState,
} from "../panel-machine";

const baseCtx: PanelContext = {
  now: 0,
  bpm: 120,
  grid: "1/16",
  swing: 50,
  playing: false,
  loop: true,
  steps: 32,
  stepsPerBar: 16,
  maxBars: 64,
  canUndo: true,
};

type Step = PanelEvent | [PanelEvent, Partial<PanelContext>];
function run(events: Step[], state: PanelState = initialPanelState(), ctx: Partial<PanelContext> = {}) {
  let s = state;
  const effects: PanelEffect[] = [];
  for (const item of events) {
    const [ev, patch] = Array.isArray(item) ? item : [item, {}];
    const r = dispatch(s, ev, { ...baseCtx, ...ctx, ...patch });
    s = r.state;
    effects.push(...r.effects);
  }
  return { state: s, effects };
}

const down = (control: PanelControl, source: "pointer" | "keyboard" | "click" = "pointer"): PanelEvent => ({
  type: "controlDown",
  control,
  source,
});
const up = (control: PanelControl): PanelEvent => ({ type: "controlUp", control });
const click = (control: PanelControl): PanelEvent[] => [down(control, "click"), up(control)];
const pad = (p: PadKey, source: "pointer" | "keyboard" = "pointer"): PanelEvent => ({
  type: "padDown",
  pad: p,
  velocity: 100,
  source,
});
const padUp = (p: PadKey): PanelEvent => ({ type: "padUp", pad: p });
const ofType = <T extends PanelEffect["type"]>(effects: PanelEffect[], type: T) =>
  effects.filter((e): e is Extract<PanelEffect, { type: T }> => e.type === type);
const lastStatus = (effects: PanelEffect[]) => ofType(effects, "screen").at(-1)?.status;
const lastDisplay = (effects: PanelEffect[]) => ofType(effects, "screen").at(-1)?.display;

const tapPad = (p: PadKey): PanelEvent[] => [pad(p), padUp(p)];
const enterSystem = () => run([...click("SHIFT"), ...click("ERASE")]).state;

describe("P8c SYSTEM mode (1.3, manual system page) — local menu only", () => {
  it("SHIFT + ERASE enters SYSTEM; no effect leaves the panel", () => {
    const r = run([...click("SHIFT"), ...click("ERASE")]);
    expect(r.state.mode.kind).toBe("SYSTEM");
    expect(
      r.effects.every((e) => e.type === "screen" || e.type === "cancelTimer" || e.type === "timer"),
    ).toBe(true);
    expect(ofType(r.effects, "screen").map((e) => e.status)).toContain("systemApprox");
  });

  it("type 301 + ENTER sets pad velocity high (kept locally); pads do not sound", () => {
    const r = run([...tapPad("3"), ...tapPad("0"), ...tapPad("1")], enterSystem());
    expect(r.state.systemEntry).toBe("301");
    expect(lastDisplay(r.effects)).toBe("301");
    expect(ofType(r.effects, "auditionPad")).toEqual([]);
    const set = run(tapPad("Enter"), r.state);
    expect(set.state.systemValues.velocity).toBe(301);
    expect(lastStatus(set.effects)).toBe("systemSet");
    expect(ofType(set.effects, "screen").at(-1)?.value).toContain("pad velocity");
    expect(set.effects.every((e) => ["screen", "timer", "cancelTimer"].includes(e.type))).toBe(true);
  });

  it("an unknown code is refused", () => {
    const r = run([...tapPad("9"), ...tapPad("9"), ...tapPad("9"), ...tapPad("Enter")], enterSystem());
    expect(lastStatus(r.effects)).toBe("systemUnknown");
    expect(r.state.systemValues).toEqual({});
  });

  it("−/+ browse the list, ENTER opens a setting, −/+ pick its value, ENTER sets, SHIFT + ENTER goes back", () => {
    let s = run([...click("PLUS")], enterSystem()).state;
    expect(s.systemIndex).toBe(1);
    s = run([...click("MINUS"), ...click("MINUS")], s).state;
    expect(s.systemIndex).toBe(SYSTEM_SETTINGS.length - 1);
    s = run([...click("PLUS")], s).state; // wrap to MIDI clock
    expect(s.systemIndex).toBe(0);
    const open = run(tapPad("Enter"), s);
    expect(open.state.systemOpen).toBe(true);
    expect(lastStatus(open.effects)).toBe("systemOpen");
    const picked = run([...click("PLUS")], open.state);
    expect(picked.state.systemValues.midiClock).toBe(101);
    const back = run([...click("SHIFT"), ...tapPad("Enter")], picked.state);
    expect(back.state.systemOpen).toBe(false);
    expect(back.state.mode.kind).toBe("SYSTEM");
    const out = run([...click("SHIFT"), ...tapPad("Enter")], back.state);
    expect(out.state.mode.kind).toBe("MAIN");
  });

  it("every manual code is in the table exactly once", () => {
    const codes = SYSTEM_SETTINGS.flatMap((x) => x.options.map((o) => o.code));
    expect(new Set(codes).size).toBe(codes.length);
    for (const c of [
      100, 102, 110, 126, 127, 131, 141, 202, 212, 302, 311, 322, 331, 402, 412, 421, 431, 502, 511,
    ])
      expect(codes).toContain(c);
  });
});
