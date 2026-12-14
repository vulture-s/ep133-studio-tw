import { describe, expect, it } from "vitest";
import {
  defineRule,
  dispatch,
  findRule,
  initialPanelState,
  knobBinding,
  PANEL_RULES,
  type PanelContext,
  type PanelControl,
  type PanelEffect,
  type PanelEvent,
  type PanelState,
  shiftActive,
  stepDisplay,
} from "../panel-machine";

const baseCtx: PanelContext = { now: 0, bpm: 96, grid: "1/16", swing: 50, playing: false, loop: false };

/** Runs events in order; returns final state and every effect. `ctx` can be patched per step. */
function run(events: Array<PanelEvent | [PanelEvent, Partial<PanelContext>]>, state = initialPanelState()) {
  let s: PanelState = state;
  const effects: PanelEffect[] = [];
  for (const item of events) {
    const [ev, patch] = Array.isArray(item) ? item : [item, {}];
    const r = dispatch(s, ev, { ...baseCtx, ...patch });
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
const pad = (p: "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "." | "Enter"): PanelEvent => ({
  type: "padDown",
  pad: p,
  velocity: 100,
  source: "pointer",
});
const kbdPad = (p: "1" | "5"): PanelEvent => ({ type: "padDown", pad: p, velocity: 100, source: "keyboard" });
const padUp = (p: "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "." | "Enter"): PanelEvent => ({
  type: "padUp",
  pad: p,
});
type PadName = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "." | "Enter";
/** Press and release a pad (a held pad does not retrigger). */
const tap = (...pads: PadName[]): PanelEvent[] => pads.flatMap((p) => [pad(p), padUp(p)]);
const ofType = <T extends PanelEffect["type"]>(effects: PanelEffect[], type: T) =>
  effects.filter((e): e is Extract<PanelEffect, { type: T }> => e.type === type);

describe("panel machine — MAIN −/+ and X/Y (P1)", () => {
  it("−/+ in MAIN move the step cursor stub and never touch BPM", () => {
    const { state, effects } = run([...click("PLUS"), ...click("PLUS"), ...click("MINUS")]);
    expect(ofType(effects, "setBpm")).toEqual([]);
    expect(state.stepCursor).toBe(1);
    expect(stepDisplay(state.stepCursor)).toBe("1.1.2");
    expect(stepDisplay(16)).toBe("2.1.1");
    expect(run(click("MINUS")).state.stepCursor).toBe(0);
  });

  it("MAIN X = input gain (approx, display only), Y = FX send placeholder", () => {
    const s = initialPanelState();
    expect(knobBinding(s, baseCtx, "x")).toMatchObject({ label: "inputGain", approx: true });
    expect(knobBinding(s, baseCtx, "y")).toMatchObject({ label: "fxSend", approx: true });
    const r = run([
      { type: "knobSet", knob: "x", value: 70 },
      { type: "knobSet", knob: "y", value: 20 },
    ]);
    expect(r.state.inputGain).toBe(70);
    expect(r.state.fxSend).toBe(20);
    expect(ofType(r.effects, "setBpm")).toEqual([]);
    expect(ofType(r.effects, "setSwing")).toEqual([]);
    expect(ofType(r.effects, "screen").map((e) => e.status)).toEqual(["inputGain", "fxSend"]);
  });

  it("MAIN returns to main mode from TEMPO / TIMING", () => {
    expect(run([...click("TEMPO"), ...click("MAIN")]).state.mode.kind).toBe("MAIN");
    expect(run([...click("TIMING"), ...click("MAIN")]).state.mode.kind).toBe("MAIN");
  });
});

describe("panel machine — TEMPO (P1)", () => {
  it("TEMPO press enters tempo mode and does not touch loop (A2)", () => {
    const { state, effects } = run(click("TEMPO"));
    expect(state.mode.kind).toBe("TEMPO");
    expect(ofType(effects, "setLoop")).toEqual([]);
    expect(ofType(effects, "screen")[0]?.status).toBe("tempoMode");
  });

  it("tapping TEMPO sets BPM from the tap interval", () => {
    const { effects } = run([
      [down("TEMPO", "click"), { now: 1000 }],
      [up("TEMPO"), { now: 1010 }],
      [down("TEMPO", "click"), { now: 1500 }],
      [up("TEMPO"), { now: 1510 }],
      [down("TEMPO", "click"), { now: 2000 }],
      [up("TEMPO"), { now: 2010 }],
    ]);
    expect(ofType(effects, "setBpm").map((e) => e.bpm)).toEqual([120, 120]);
  });

  it("taps further apart than the window restart the measurement", () => {
    const { effects } = run([
      [down("TEMPO", "click"), { now: 0 }],
      [up("TEMPO"), { now: 0 }],
      [down("TEMPO", "click"), { now: 5000 }],
      [up("TEMPO"), { now: 5000 }],
    ]);
    expect(ofType(effects, "setBpm")).toEqual([]);
  });

  it("hold TEMPO + number pads types a BPM, committed on release; pads do not sound", () => {
    const { state, effects } = run([down("TEMPO"), pad("1"), padUp("1"), pad("3"), pad("2"), up("TEMPO")]);
    expect(ofType(effects, "auditionPad")).toEqual([]);
    expect(ofType(effects, "setBpm").map((e) => e.bpm)).toEqual([132]);
    expect(state.entry).toBeNull();
  });

  it("typed BPM accepts a decimal and 40–399, stored as a whole 40–240 BPM (approx)", () => {
    const dec = run([down("TEMPO"), ...tap("1", "2", "8", ".", ".", "5"), up("TEMPO")]);
    expect(ofType(dec.effects, "screen").map((e) => e.value)).toContain("128.5 → 129");
    expect(ofType(dec.effects, "setBpm").map((e) => e.bpm)).toEqual([129]);
    expect(ofType(dec.effects, "screen").at(-1)?.status).toBe("bpmEntryApprox");

    const high = run([down("TEMPO"), ...tap("3", "9", "9"), up("TEMPO")]);
    expect(ofType(high.effects, "setBpm").map((e) => e.bpm)).toEqual([240]);

    const low = run([down("TEMPO"), pad("3"), pad("0"), up("TEMPO")]);
    expect(ofType(low.effects, "setBpm")).toEqual([]);
    expect(ofType(low.effects, "screen").at(-1)).toMatchObject({ display: "Err", status: "bpmEntryInvalid" });

    const tooHigh = run([down("TEMPO"), ...tap("4", "0", "0"), up("TEMPO")]);
    expect(ofType(tooHigh.effects, "setBpm")).toEqual([]);
  });

  it("ENTER commits a typed BPM while TEMPO is still held", () => {
    const { state, effects } = run([down("TEMPO"), pad("9"), pad("0"), pad("Enter")]);
    expect(ofType(effects, "setBpm").map((e) => e.bpm)).toEqual([90]);
    expect(state.entry).toBeNull();
    expect(ofType(run([up("TEMPO")], state).effects, "setBpm")).toEqual([]);
  });

  it("TEMPO mode: −/+ = BPM ±1, X = BPM in 60–180, Y = metronome volume (placeholder)", () => {
    const entered = run(click("TEMPO")).state;
    expect(ofType(run(click("PLUS"), entered).effects, "setBpm")).toEqual([{ type: "setBpm", bpm: 97 }]);
    expect(ofType(run(click("MINUS"), entered).effects, "setBpm")).toEqual([{ type: "setBpm", bpm: 95 }]);
    expect(knobBinding(entered, { ...baseCtx, bpm: 200 }, "x")).toMatchObject({
      min: 60,
      max: 180,
      value: 180,
    });
    expect(knobBinding(entered, { ...baseCtx, bpm: 40 }, "x")).toMatchObject({ value: 60 });
    const x = run([{ type: "knobSet", knob: "x", value: 150 }], entered);
    expect(ofType(x.effects, "setBpm")).toEqual([{ type: "setBpm", bpm: 150 }]);
    const y = run([{ type: "knobSet", knob: "y", value: 80 }], entered);
    expect(y.state.metronomeVolume).toBe(80);
    expect(ofType(y.effects, "setBpm")).toEqual([]);
    expect(ofType(y.effects, "setSwing")).toEqual([]);
  });

  it("SHIFT + TEMPO captures a loop (P5 7.7, approx), consumes SHIFT; TEMPO leaves it (A16)", () => {
    const on = run([...click("SHIFT"), ...click("TEMPO")]);
    expect(ofType(on.effects, "setLoop")).toEqual([{ type: "setLoop", on: true }]);
    expect(on.state.shiftLatched).toBe(false);
    expect(on.state.mode.kind).toBe("LOOP");
    const off = run(click("TEMPO"), on.state);
    expect(off.state.loop).toBeNull();
    expect(off.state.mode.kind).toBe("MAIN");
  });
});

describe("panel machine — TIMING (P1)", () => {
  it("TIMING press enters timing mode without changing the grid", () => {
    const { state, effects } = run(click("TIMING"));
    expect(state.mode.kind).toBe("TIMING");
    expect(ofType(effects, "setGrid")).toEqual([]);
  });

  it("TIMING X picks one of the 8 note intervals", () => {
    const entered = run(click("TIMING")).state;
    expect(knobBinding(entered, baseCtx, "x")).toMatchObject({ min: 0, max: 7, value: 5 });
    const values = [0, 4, 7].map(
      (value) => ofType(run([{ type: "knobSet", knob: "x", value }], entered).effects, "setGrid")[0]?.grid,
    );
    expect(values).toEqual(["1/1", "1/8T", "1/32"]);
  });

  it("TIMING Y sets swing and says when the interval ignores it", () => {
    const entered = run(click("TIMING")).state;
    const at16 = run([{ type: "knobSet", knob: "y", value: 60 }], entered);
    expect(ofType(at16.effects, "setSwing")).toEqual([{ type: "setSwing", swing: 60 }]);
    expect(ofType(at16.effects, "screen")[0]?.status).toBe("swing");
    const at4 = run([[{ type: "knobSet", knob: "y", value: 60 }, { grid: "1/4" }]], entered);
    expect(ofType(at4.effects, "screen")[0]?.status).toBe("swingInactive");
  });

  it("TIMING −/+ = quantize / free time (approx)", () => {
    const entered = run(click("TIMING")).state;
    const free = run(click("PLUS"), entered);
    expect(free.state.quantize).toBe(false);
    expect(ofType(free.effects, "screen")[0]?.status).toBe("freeTime");
    expect(run(click("MINUS"), free.state).state.quantize).toBe(true);
    expect(ofType(free.effects, "setBpm")).toEqual([]);
  });

  it("SHIFT + TIMING consumes SHIFT, keeps the grid and enters timing correct (A9)", () => {
    const r = run([...click("SHIFT"), ...click("TIMING")]);
    expect(r.state.mode.kind).toBe("TIMING_CORRECT");
    expect(r.state.shiftLatched).toBe(false);
    expect(ofType(r.effects, "setGrid")).toEqual([]);
  });
});

describe("panel machine — SHIFT and holds (P1)", () => {
  it("a click on SHIFT latches, a second click unlatches", () => {
    const once = run(click("SHIFT"));
    expect(once.state.shiftLatched).toBe(true);
    expect(shiftActive(once.state)).toBe(true);
    expect(run(click("SHIFT"), once.state).state.shiftLatched).toBe(false);
  });

  it("a pointer press-and-release on SHIFT behaves like a click (latch)", () => {
    expect(run([down("SHIFT", "pointer"), up("SHIFT")]).state.shiftLatched).toBe(true);
  });

  it("keyboard SHIFT is a true hold and never latches", () => {
    const held = run([down("SHIFT", "keyboard")]);
    expect(shiftActive(held.state)).toBe(true);
    const released = run([up("SHIFT")], held.state);
    expect(shiftActive(released.state)).toBe(false);
    const combo = run([down("SHIFT", "keyboard"), ...click("TEMPO"), up("SHIFT")]);
    expect(ofType(combo.effects, "setLoop")).toHaveLength(1);
    expect(shiftActive(combo.state)).toBe(false);
  });

  it("holding SHIFT with the mouse while another key is pressed is a combo and does not latch", () => {
    const r = run([down("SHIFT", "pointer"), ...click("TEMPO"), up("SHIFT")]);
    expect(ofType(r.effects, "setLoop")).toHaveLength(1);
    expect(r.state.shiftLatched).toBe(false);
  });

  it.each<[string, PanelEvent[]]>([
    ["PLUS", click("PLUS")],
    ["MINUS", click("MINUS")],
    ["TEMPO", click("TEMPO")],
    ["TIMING", click("TIMING")],
    ["KEYS", click("KEYS")],
    ["FADER", click("FADER")],
    ["PLAY", click("PLAY")],
    ["RECORD", click("RECORD")],
    ["SOUND", click("SOUND")],
    ["MAIN", click("MAIN")],
    ["SAMPLE", click("SAMPLE")],
    ["FX", click("FX")],
    ["ERASE", click("ERASE")],
    ["pad", [pad("5"), padUp("5")]],
    [
      "group",
      [
        { type: "groupDown", group: "B", source: "click" },
        { type: "groupUp", group: "B" },
      ],
    ],
    ["knob", [{ type: "knobGrab", knob: "x" }]],
  ])("the SHIFT latch is consumed by %s (A21)", (_name, events) => {
    const latched = run(click("SHIFT")).state;
    expect(run(events, latched).state.shiftLatched).toBe(false);
  });

  it("SHIFT changes FX's meaning (P6: SHIFT + FX = output, FX = FX mode) and is consumed", () => {
    const shifted = run([...click("SHIFT"), ...click("FX")]);
    expect(shifted.state.mode.kind).toBe("OUTPUT");
    expect(shifted.state.shiftLatched).toBe(false);
    expect(run(click("FX")).state.mode.kind).toBe("FX");
  });

  it("SHIFT + GROUP does not switch group (P2: it copies / pastes / undoes instead)", () => {
    const r = run([...click("SHIFT"), { type: "groupDown", group: "C", source: "click" }]);
    expect(ofType(r.effects, "selectGroup")).toEqual([]);
    expect(ofType(r.effects, "screen").at(-1)?.status).toBe("copyBar");
    expect(ofType(run([{ type: "groupDown", group: "C", source: "click" }]).effects, "selectGroup")).toEqual([
      { type: "selectGroup", group: "C" },
    ]);
  });

  it("KEYS click toggles the overlay; holding KEYS while a pad is pressed is a combo, not a toggle", () => {
    expect(run(click("KEYS")).state.keys).toBe(true);
    const held = run([down("KEYS", "pointer"), kbdPad("5"), padUp("5"), up("KEYS")]);
    expect(held.state.keys).toBe(false);
    // P3: hold KEYS + pad = transpose (§9.3), so the pad does not sound.
    expect(ofType(held.effects, "auditionPad")).toEqual([]);
    expect(held.state.keysRoot).toBe(7);
  });

  it("FADER click no longer cycles (P4: hold FADER + pad picks the parameter)", () => {
    expect(ofType(run(click("FADER")).effects, "legacyPress")).toEqual([]);
    expect(run(click("FADER")).state.faderAssign.A).toBe(0);
    expect(ofType(run([down("FADER"), pad("7"), up("FADER")]).effects, "legacyPress")).toEqual([]);
  });

  it("a second down of a held control (auto-repeat) is ignored", () => {
    const entered = run(click("TEMPO")).state;
    const r = run([down("PLUS", "keyboard"), down("PLUS", "keyboard")], entered);
    expect(ofType(r.effects, "setBpm")).toHaveLength(1);
  });

  it("held set tracks controls, pads and groups from different sources", () => {
    const r = run([
      down("KEYS", "pointer"),
      kbdPad("1"),
      { type: "groupDown", group: "A", source: "keyboard" },
    ]);
    expect(r.state.held["fn:KEYS"]).toMatchObject({ source: "pointer", combo: true });
    expect(r.state.held["pad:1"]).toMatchObject({ source: "keyboard" });
    expect(r.state.held["group:A"]).toMatchObject({ source: "keyboard" });
    const cleared = run([{ type: "releaseAll" }], r.state);
    expect(cleared.state.held).toEqual({});
  });

  it("releaseAll cancels a pending digit entry instead of committing it", () => {
    const r = run([down("TEMPO"), pad("1"), pad("2"), pad("0"), { type: "releaseAll" }]);
    expect(ofType(r.effects, "setBpm")).toEqual([]);
    expect(r.state.entry).toBeNull();
  });
});

describe("panel machine — rule table extension", () => {
  it("the most specific matching rule wins (held controls beat mode-only rules)", () => {
    const extra = defineRule({
      id: "test:record+plus",
      on: "controlDown",
      control: "PLUS",
      held: ["RECORD"],
      run: (s) => ({ state: s, effects: [{ type: "screen", display: "LEN", status: "notYet" }] }),
    });
    PANEL_RULES.push(extra);
    try {
      const recordHeld = run([down("RECORD")]).state;
      expect(findRule(recordHeld, down("PLUS"))?.id).toBe("test:record+plus");
      expect(findRule(initialPanelState(), down("PLUS"))?.id).toBe("main:minusplus:step");
    } finally {
      PANEL_RULES.splice(PANEL_RULES.indexOf(extra), 1);
    }
  });

  it("−/+ in SYSTEM browse the local system menu instead of changing BPM", () => {
    const fx = { ...initialPanelState(), mode: { kind: "SYSTEM" as const } };
    const r = run(click("PLUS"), fx);
    expect(ofType(r.effects, "setBpm")).toEqual([]);
    expect(ofType(r.effects, "screen")[0]?.status).toBe("systemMenu");
    expect(knobBinding(fx, baseCtx, "x")).toBeNull();
  });
});
