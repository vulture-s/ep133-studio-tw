import type { GroupId, PadKey } from "@ep133/core/device";
import { FADER_PARAMS } from "@ep133/hardware/unit";
import { describe, expect, it } from "vitest";
import {
  automatedParams,
  clearLanes,
  clearStepPoints,
  laneValueAt,
  setPoint,
  valuesAt,
} from "../fader-automation";
import {
  FADER_DEFAULTS,
  FADER_PARAM_CODES,
  FADER_PARAM_NAMES,
  FADER_PARAM_PADS,
  faderHz,
  groupMix,
  PARAM,
} from "../fader-params";
import { FADER_ERASE_HOLD_MS, faderTarget } from "../p4-rules";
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
  group: "A",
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
const pad = (p: PadKey): PanelEvent => ({ type: "padDown", pad: p, velocity: 100, source: "pointer" });
const padUp = (p: PadKey): PanelEvent => ({ type: "padUp", pad: p });
const groupDown = (g: GroupId): PanelEvent => ({ type: "groupDown", group: g, source: "pointer" });
const groupUp = (g: GroupId): PanelEvent => ({ type: "groupUp", group: g });
const fader = (value: number): PanelEvent[] => [{ type: "faderGrab" }, { type: "faderSet", value }];
const timer = (id: string): PanelEvent => ({ type: "timer", id });
const ofType = <T extends PanelEffect["type"]>(effects: PanelEffect[], type: T) =>
  effects.filter((e): e is Extract<PanelEffect, { type: T }> => e.type === type);
const lastScreen = (effects: PanelEffect[]) => ofType(effects, "screen").at(-1);

describe("P4 — fader parameters (10.2)", () => {
  it("10.2: the 12 names / pads / codes match the panel's FADER_PARAMS legend (推定 order)", () => {
    expect(FADER_PARAMS.map((p) => p.legend)).toEqual([...FADER_PARAM_NAMES]);
    expect(FADER_PARAMS.map((p) => p.pad)).toEqual([...FADER_PARAM_PADS]);
    expect(FADER_PARAMS.map((p) => p.code)).toEqual([...FADER_PARAM_CODES]);
  });

  it("10.4: default positions leave the sound unchanged; LEVEL / PAN / PITCH / LPF / HPF map to the mix", () => {
    const neutral = groupMix(FADER_DEFAULTS);
    expect(neutral.gain).toBeCloseTo(1);
    expect(neutral.pan).toBe(0);
    expect(neutral.semitones).toBe(0);
    expect(neutral.lpfHz).toBeCloseTo(20000);
    expect(neutral.hpfHz).toBeCloseTo(20);
    expect(neutral.velocityScale).toBe(1);
    expect(neutral.attack).toBe(0);
    expect(neutral.releaseScale).toBe(1);
    const v = [...FADER_DEFAULTS];
    v[PARAM.LEVEL] = 40;
    v[PARAM.PAN] = 100;
    v[PARAM.PITCH] = 100;
    v[PARAM.LPF] = 50;
    v[PARAM.HPF] = 50;
    const m = groupMix(v, 50);
    expect(m.gain).toBeCloseTo(0.25);
    expect(m.pan).toBe(1);
    expect(m.semitones).toBe(12);
    expect(m.lpfHz).toBeCloseTo(faderHz(50));
    expect(m.hpfHz).toBeCloseTo(faderHz(50));
  });
});

describe("P4 — FADER key and fader (§4.5, §9.4)", () => {
  it("1.11: the fader moves the group's LEVEL by default, per group", () => {
    const a = run(fader(30));
    expect(a.state.faderValues.A[PARAM.LEVEL]).toBe(30);
    expect(a.state.faderValues.B[PARAM.LEVEL]).toBe(FADER_DEFAULTS[PARAM.LEVEL]);
    const b = run(fader(55), a.state, { group: "B" });
    expect(b.state.faderValues.B[PARAM.LEVEL]).toBe(55);
    expect(b.state.faderValues.A[PARAM.LEVEL]).toBe(30);
    expect(lastScreen(b.effects)?.status).toBe("faderValue");
  });

  it("10.1: hold FADER + pad picks the group's parameter (remembered per group); the pad does not sound", () => {
    const r = run([down("FADER"), pad("8"), padUp("8"), up("FADER")]);
    expect(r.state.faderAssign.A).toBe(PARAM.PITCH);
    expect(r.state.faderAssign.B).toBe(PARAM.LEVEL);
    expect(ofType(r.effects, "auditionPad")).toEqual([]);
    expect(lastScreen(r.effects)?.display).toBe("PTC");
    const moved = run(fader(100), r.state);
    expect(moved.state.faderValues.A[PARAM.PITCH]).toBe(100);
    expect(moved.state.faderValues.A[PARAM.LEVEL]).toBe(FADER_DEFAULTS[PARAM.LEVEL]);
    // Group B keeps its own assignment.
    const inB = run([down("FADER"), pad("3"), padUp("3"), up("FADER")], moved.state, { group: "B" });
    expect(inB.state.faderAssign).toMatchObject({ A: PARAM.PITCH, B: PARAM.PAN });
  });

  it("10.1: a FADER click alone shows the parameter and does not cycle", () => {
    const r = run(click("FADER"));
    expect(r.state.faderAssign.A).toBe(PARAM.LEVEL);
    expect(ofType(r.effects, "screen")[0]?.display).toBe("LVL");
  });

  it("10.3: holding FADER blinks the parameters that have automation; release clears", () => {
    const ctx = { automatedParams: () => [PARAM.LEVEL, PARAM.LPF] };
    const pressed = run([down("FADER")], initialPanelState(), ctx);
    expect(ofType(pressed.effects, "faderHints")[0]).toMatchObject({
      group: "A",
      pads: ["7", "4"],
      current: "7",
    });
    const released = run([up("FADER")], pressed.state, ctx);
    expect(ofType(released.effects, "faderHints")[0]).toMatchObject({ pads: [], current: null });
  });

  it("10.4: values that Studio cannot play are stored and flagged (TIME / MOD); →FX is audio", () => {
    const s = run([down("FADER"), pad("9"), padUp("9"), up("FADER")]).state;
    const r = run(fader(70), s);
    expect(r.state.faderValues.A[PARAM.TIME]).toBe(70);
    expect(lastScreen(r.effects)?.status).toBe("faderValueStored");
    const fx = run(fader(55), run([down("FADER"), pad("6"), padUp("6"), up("FADER")]).state);
    expect(fx.state.faderValues.A[PARAM.FX]).toBe(55);
    expect(lastScreen(fx.effects)?.status).toBe("faderValue");
    const atk = run(fader(40), run([down("FADER"), pad("1"), padUp("1"), up("FADER")]).state);
    expect(lastScreen(atk.effects)?.status).toBe("faderValueApprox");
  });

  it("10.5: SHIFT + FADER resets the fader (RES), again undoes (SET); not while playing", () => {
    const moved = run(fader(20)).state;
    const reset = run([...click("SHIFT"), ...click("FADER")], moved);
    expect(reset.state.faderValues.A[PARAM.LEVEL]).toBe(FADER_DEFAULTS[PARAM.LEVEL]);
    expect(ofType(reset.effects, "screen").map((e) => e.display)).toContain("RES");
    const undo = run([...click("SHIFT"), ...click("FADER")], reset.state);
    expect(undo.state.faderValues.A[PARAM.LEVEL]).toBe(20);
    expect(lastScreen(undo.effects)?.display).toBe("SET");
    const playing = run([...click("SHIFT"), ...click("FADER")], moved, { playing: true });
    expect(playing.state.faderValues.A[PARAM.LEVEL]).toBe(20);
    expect(lastScreen(playing.effects)?.status).toBe("faderResetPlaying");
  });

  it("10.6: SHIFT + fader drag consumes the latch and does not reset (fine adjust is the Unit's drag speed)", () => {
    const r = run([...click("SHIFT"), ...fader(45)]);
    expect(r.state.shiftLatched).toBe(false);
    expect(r.state.faderValues.A[PARAM.LEVEL]).toBe(45);
  });

  it("6.6: hold GROUP + fader = that group's project volume, never automated even with RECORD held", () => {
    const r = run([groupDown("C"), ...fader(35), groupUp("C")]);
    expect(r.state.groupVolume.C).toBe(35);
    expect(r.state.faderValues.C[PARAM.LEVEL]).toBe(FADER_DEFAULTS[PARAM.LEVEL]);
    expect(lastScreen(r.effects)?.status).toBe("groupVolume");
    const rec = run([down("RECORD"), groupDown("B"), ...fader(10)]);
    expect(rec.state.groupVolume.B).toBe(10);
    expect(ofType(rec.effects, "recordAutomation")).toEqual([]);
    expect(groupMix(FADER_DEFAULTS, 35).gain).toBeCloseTo(0.35);
  });

  it("10.7: in FX mode the fader is the group's FX send, and RECORD + fader automates PARAM.FX", () => {
    const r = run(fader(64), initialPanelState(), { fxMode: true });
    expect(r.state.faderValues.A[PARAM.FX]).toBe(64);
    expect(r.state.faderValues.A[PARAM.LEVEL]).toBe(FADER_DEFAULTS[PARAM.LEVEL]);
    expect(lastScreen(r.effects)?.status).toBe("faderFxSend");
    expect(faderTarget(r.state, { ...baseCtx, fxMode: true })).toMatchObject({ kind: "fxSend", value: 64 });

    const recFx = run([down("RECORD"), ...fader(72)], {
      ...initialPanelState(),
      mode: { kind: "FX" },
      stepCursor: 3,
    });
    expect(recFx.state.faderValues.A[PARAM.FX]).toBe(72);
    expect(recFx.state.faderValues.A[PARAM.LEVEL]).toBe(FADER_DEFAULTS[PARAM.LEVEL]);
    expect(ofType(recFx.effects, "recordAutomation")).toEqual([
      { type: "recordAutomation", group: "A", param: PARAM.FX, value: 72, step: 3 },
    ]);
  });
});

describe("P4 — fader automation (§9.4, §9.6)", () => {
  it("2.13: hold RECORD + fader records; stopped = latched to the step cursor, playing = the playhead", () => {
    const s: PanelState = { ...initialPanelState(), stepCursor: 5 };
    const stopped = run([down("RECORD"), ...fader(60)], s);
    expect(ofType(stopped.effects, "recordAutomation")).toEqual([
      { type: "recordAutomation", group: "A", param: PARAM.LEVEL, value: 60, step: 5 },
    ]);
    const playing = run([down("RECORD"), ...fader(61)], s, { playing: true });
    expect(ofType(playing.effects, "recordAutomation")[0]?.step).toBe("playhead");
    // Without RECORD held nothing is recorded.
    expect(ofType(run(fader(62), s).effects, "recordAutomation")).toEqual([]);
  });

  it("3.7: stopped, hold ERASE + FADER 2 s → FDR then DEL, all of the group's automation erased", () => {
    const held = run([down("ERASE"), down("FADER")]);
    expect(ofType(held.effects, "timer")).toEqual([
      { type: "timer", id: "faderErase", ms: FADER_ERASE_HOLD_MS },
    ]);
    const fired = run([timer("faderErase")], held.state);
    expect(ofType(fired.effects, "clearAutomation")).toEqual([
      { type: "clearAutomation", group: "A", params: "all" },
    ]);
    expect(lastScreen(fired.effects)?.display).toBe("FDR");
    expect(lastScreen(run([timer("faderEraseDel")], fired.state).effects)?.display).toBe("DEL");
    // Released early: the timer is cancelled and nothing is erased.
    const early = run([down("FADER"), down("ERASE"), up("ERASE")]);
    expect(ofType(early.effects, "cancelTimer").map((e) => e.id)).toContain("faderErase");
    expect(ofType(run([timer("faderErase")], early.state).effects, "clearAutomation")).toEqual([]);
  });

  it("3.8: playing, hold ERASE + FADER erases movements live; the fader returns on release", () => {
    const moved = run(fader(30)).state;
    const live = run([down("ERASE"), down("FADER")], moved, { playing: true });
    expect(live.state.faderEraseLive).toMatchObject({ group: "A", params: "all" });
    const during = run(fader(90), live.state, { playing: true });
    const released = run([up("FADER")], during.state, { playing: true });
    expect(released.state.faderEraseLive).toBeNull();
    expect(released.state.faderValues.A[PARAM.LEVEL]).toBe(30);
  });

  it("3.9: ERASE + FADER + pad erases only that parameter (stopped now; playing narrows the live erase)", () => {
    const r = run([down("ERASE"), down("FADER"), pad("4")]);
    expect(ofType(r.effects, "clearAutomation")).toEqual([
      { type: "clearAutomation", group: "A", params: [PARAM.LPF] },
    ]);
    expect(ofType(r.effects, "auditionPad")).toEqual([]);
    expect(ofType(r.effects, "cancelTimer").map((e) => e.id)).toContain("faderErase");
    const live = run([down("ERASE"), down("FADER"), pad("4"), pad("5")], initialPanelState(), {
      playing: true,
    });
    expect(live.state.faderEraseLive?.params).toEqual([PARAM.LPF, PARAM.HPF]);
  });

  it("automation lanes: latch to the latest point, wrap before the first, erase per step / lane / group", () => {
    let a = setPoint({}, "A", PARAM.LEVEL, 4, 20);
    a = setPoint(a, "A", PARAM.LEVEL, 12, 70);
    a = setPoint(a, "A", PARAM.LPF, 0, 10);
    a = setPoint(a, "B", PARAM.PAN, 3, 99);
    expect(laneValueAt(a.A?.[PARAM.LEVEL], 2)).toBe(70);
    expect(laneValueAt(a.A?.[PARAM.LEVEL], 4)).toBe(20);
    expect(laneValueAt(a.A?.[PARAM.LEVEL], 11)).toBe(20);
    expect(automatedParams(a, "A")).toEqual([PARAM.LEVEL, PARAM.LPF]);
    expect(valuesAt(FADER_DEFAULTS, a, "A", 13)[PARAM.LEVEL]).toBe(70);
    expect(valuesAt(FADER_DEFAULTS, a, "C", 13)).toBe(FADER_DEFAULTS);
    const stepCleared = clearStepPoints(a, "A", "all", 4);
    expect(laneValueAt(stepCleared.A?.[PARAM.LEVEL], 5)).toBe(70);
    expect(automatedParams(clearLanes(a, "A", [PARAM.LPF]), "A")).toEqual([PARAM.LEVEL]);
    const gone = clearLanes(a, "A", "all");
    expect(automatedParams(gone, "A")).toEqual([]);
    expect(automatedParams(gone, "B")).toEqual([PARAM.PAN]);
  });
});

describe("P4 item 0 — sticky hold release (controlUp.cancel)", () => {
  it("a sticky key released with nothing in between does not run its click meaning", () => {
    const cancelled = run([down("KEYS"), { type: "controlUp", control: "KEYS", cancel: true }]);
    expect(cancelled.state.keys).toBe(false);
    expect(run([down("KEYS"), up("KEYS")]).state.keys).toBe(true);
  });

  it("after a combo, the sticky release is a normal release (TEMPO digits commit)", () => {
    const r = run([
      down("TEMPO"),
      pad("9"),
      padUp("9"),
      pad("0"),
      padUp("0"),
      { type: "controlUp", control: "TEMPO", cancel: true },
    ]);
    expect(ofType(r.effects, "setBpm")).toEqual([{ type: "setBpm", bpm: 90 }]);
  });
});
