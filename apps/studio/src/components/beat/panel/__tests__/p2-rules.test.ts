import type { PadKey } from "@ep133/core/device";
import { describe, expect, it } from "vitest";
import { COPY_DOUBLE_MS, COUNT_IN_BEATS } from "../p2-rules";
import {
  dispatch,
  initialPanelState,
  knobBinding,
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
const group = (g: "A" | "B" | "C" | "D"): PanelEvent => ({ type: "groupDown", group: g, source: "pointer" });
const timer = (id: string): PanelEvent => ({ type: "timer", id });
const ofType = <T extends PanelEffect["type"]>(effects: PanelEffect[], type: T) =>
  effects.filter((e): e is Extract<PanelEffect, { type: T }> => e.type === type);
const lastStatus = (effects: PanelEffect[]) => ofType(effects, "screen").at(-1)?.status;
const lastDisplay = (effects: PanelEffect[]) => ofType(effects, "screen").at(-1)?.display;

describe("P2 step cursor (2.11, 4.7, A3, A18)", () => {
  it("2.11 −/+ in MAIN while stopped move one step and show BAR.BEAT.STEP", () => {
    const r = run([...click("PLUS"), ...click("PLUS"), ...click("PLUS"), ...click("PLUS"), ...click("PLUS")]);
    expect(r.state.stepCursor).toBe(5);
    expect(lastDisplay(r.effects)).toBe("1.2.2");
    expect(lastStatus(r.effects)).toBe("stepCursor");
    expect(ofType(r.effects, "setBpm")).toEqual([]);
  });

  it("2.11 the cursor stays inside the pattern and at 1.1.1", () => {
    expect(run(click("MINUS")).state.stepCursor).toBe(0);
    const end = run(click("PLUS"), { ...initialPanelState(), stepCursor: 31 });
    expect(end.state.stepCursor).toBe(31);
  });

  it("2.11 the display follows the grid (1/8 = 8 steps per bar)", () => {
    const r = run(click("PLUS"), { ...initialPanelState(), stepCursor: 7 }, { stepsPerBar: 8, steps: 16 });
    expect(lastDisplay(r.effects)).toBe("2.1.1");
  });

  it("2.11 −/+ in MAIN while playing do not walk the cursor (pattern switching is P5)", () => {
    const r = run(click("PLUS"), initialPanelState(), { playing: true });
    expect(r.state.stepCursor).toBe(0);
    expect(lastStatus(r.effects)).toBe("notYet");
  });

  it("4.7 SHIFT + −/+ moves one bar and keeps the step inside the bar", () => {
    const fwd = run([...click("SHIFT"), ...click("PLUS")], { ...initialPanelState(), stepCursor: 5 });
    expect(fwd.state.stepCursor).toBe(21);
    expect(lastDisplay(fwd.effects)).toBe("2.2.2");
    expect(fwd.state.shiftLatched).toBe(false);
    const back = run([...click("SHIFT"), ...click("MINUS")], fwd.state);
    expect(back.state.stepCursor).toBe(5);
  });

  it("A18 hold SHIFT + − until 1.1.1: SHIFT + − clamps to 1.1.1 and auto-repeats while held", () => {
    const start = { ...initialPanelState(), stepCursor: 21 };
    const r = run([down("SHIFT", "keyboard"), down("MINUS", "keyboard")], start);
    expect(r.state.stepCursor).toBe(5);
    expect(ofType(r.effects, "timer")).toEqual([{ type: "timer", id: "repeat", ms: 400 }]);
    const again = run([timer("repeat")], r.state);
    expect(again.state.stepCursor).toBe(0);
    expect(lastDisplay(again.effects)).toBe("1.1.1");
    const released = run([up("MINUS"), timer("repeat")], again.state);
    expect(released.state.repeat).toBeNull();
    expect(ofType(released.effects, "cancelTimer")).toEqual([{ type: "cancelTimer", id: "repeat" }]);
  });
});

describe("P2 RECORD flow (1.13, 2.1–2.10, 2.12)", () => {
  it("1.13 RECORD click arms (shows the length), second click disarms", () => {
    const armed = run(click("RECORD"));
    expect(armed.state.record).toBe("armed");
    expect(lastStatus(armed.effects)).toBe("recordArmed");
    expect(lastDisplay(armed.effects)).toBe("2");
    expect(run(click("RECORD"), armed.state).state.record).toBe("off");
  });

  it("2.1 RECORD → PLAY = 4-beat count-in with clicks, then record + play", () => {
    const armed = run(click("RECORD")).state;
    let r = run([down("PLAY")], armed);
    expect(r.state.record).toBe("countIn");
    expect(ofType(r.effects, "transport")).toEqual([]);
    expect(ofType(r.effects, "timer")).toEqual([{ type: "timer", id: "countIn", ms: 500 }]);
    let clicks = ofType(r.effects, "metronomeClick").length;
    for (let i = 1; i < COUNT_IN_BEATS; i++) {
      r = run([timer("countIn")], r.state);
      clicks += ofType(r.effects, "metronomeClick").length;
    }
    expect(clicks).toBe(COUNT_IN_BEATS);
    expect(r.state.record).toBe("countIn");
    r = run([timer("countIn")], r.state);
    expect(r.state.record).toBe("recording");
    expect(ofType(r.effects, "transport")).toEqual([{ type: "transport", action: "play" }]);
  });

  it("2.2 PLAY while recording stops and disarms", () => {
    const recording = { ...initialPanelState(), record: "recording" as const };
    const r = run([down("PLAY")], recording, { playing: true });
    expect(r.state.record).toBe("off");
    expect(ofType(r.effects, "transport")).toEqual([{ type: "transport", action: "stop" }]);
  });

  it("2.2 PLAY during the count-in cancels it", () => {
    const counting = run([...click("RECORD"), down("PLAY"), up("PLAY")]).state;
    const r = run([down("PLAY")], counting);
    expect(r.state.record).toBe("off");
    expect(ofType(r.effects, "cancelTimer")).toEqual([{ type: "cancelTimer", id: "countIn" }]);
  });

  it("2.3 RECORD while recording exits record, playback continues", () => {
    const recording = { ...initialPanelState(), record: "recording" as const };
    const r = run(click("RECORD"), recording, { playing: true });
    expect(r.state.record).toBe("off");
    expect(ofType(r.effects, "transport")).toEqual([]);
  });

  it("2.3 RECORD while playing (not recording) starts recording at once", () => {
    const r = run(click("RECORD"), initialPanelState(), { playing: true });
    expect(r.state.record).toBe("recording");
  });

  it("2.4 RECORD + PLAY together records with no count-in, and RECORD's release does not disarm", () => {
    const r = run([down("RECORD"), down("PLAY"), up("PLAY"), up("RECORD")]);
    expect(r.state.record).toBe("recording");
    expect(ofType(r.effects, "metronomeClick")).toEqual([]);
    expect(ofType(r.effects, "transport")).toEqual([{ type: "transport", action: "play" }]);
  });

  it("2.5 RECORD → SHIFT + PLAY counts in and then restarts from the pattern start", () => {
    let r = run([...click("RECORD"), ...click("SHIFT"), down("PLAY")]);
    expect(r.state.record).toBe("countIn");
    for (let i = 0; i < COUNT_IN_BEATS; i++) r = run([timer("countIn:restart")], r.state);
    expect(r.state.record).toBe("recording");
    expect(ofType(r.effects, "transport")).toEqual([{ type: "transport", action: "restart" }]);
  });

  it("2.6 RECORD → −/+ sets the pattern length in bars (1 … max)", () => {
    const armed = run(click("RECORD")).state;
    const plus = run(click("PLUS"), armed);
    expect(ofType(plus.effects, "setLength")).toEqual([{ type: "setLength", bars: 3 }]);
    expect(lastStatus(plus.effects)).toBe("patternLength");
    const minus = run(click("MINUS"), armed, { steps: 16 });
    expect(ofType(minus.effects, "setLength")).toEqual([{ type: "setLength", bars: 1 }]);
  });

  it("2.6 the length stops at Studio's cap (近似 when below 99 bars)", () => {
    const armed = run(click("RECORD")).state;
    const r = run(click("PLUS"), armed, { steps: 64 * 16, maxBars: 64 });
    expect(ofType(r.effects, "setLength")).toEqual([{ type: "setLength", bars: 64 }]);
    expect(lastStatus(r.effects)).toBe("patternLengthCapped");
  });

  it("2.6 after a pad is written, −/+ walk the step cursor again (推定)", () => {
    const r = run([...click("RECORD"), pad("1"), padUp("1"), ...click("PLUS")]);
    expect(ofType(r.effects, "setLength")).toEqual([]);
    expect(r.state.stepCursor).toBe(1);
  });

  it("2.7 RECORD → hold SHIFT + + duplicates the notes and doubles the length", () => {
    const armed = run(click("RECORD")).state;
    const r = run([down("SHIFT", "keyboard"), down("PLUS", "keyboard")], armed);
    expect(ofType(r.effects, "duplicateDouble")).toEqual([{ type: "duplicateDouble" }]);
    expect(lastDisplay(r.effects)).toBe("4");
    const capped = run([down("SHIFT", "keyboard"), down("PLUS", "keyboard")], armed, {
      steps: 48 * 16,
    });
    expect(ofType(capped.effects, "duplicateDouble")).toEqual([]);
    expect(lastStatus(capped.effects)).toBe("duplicateTooLong");
  });

  it("2.8 holding RECORD + −/+ while playing changes the length live, without toggling record", () => {
    const r = run([down("RECORD"), ...click("PLUS"), up("RECORD")], initialPanelState(), { playing: true });
    expect(ofType(r.effects, "setLength")).toEqual([{ type: "setLength", bars: 3 }]);
    expect(r.state.record).toBe("off");
  });

  it("2.9 overdub: hold RECORD + pad while playing writes at the playhead", () => {
    const r = run([down("RECORD"), pad("5")], initialPanelState(), { playing: true });
    expect(ofType(r.effects, "writePad")).toEqual([
      { type: "writePad", pad: "5", velocity: 100, step: "playhead" },
    ]);
    expect(ofType(r.effects, "auditionPad")).toHaveLength(1);
    const recording = run([pad("6")], { ...initialPanelState(), record: "recording" }, { playing: true });
    expect(ofType(recording.effects, "writePad")[0]?.step).toBe("playhead");
  });

  it("2.10 RECORD → ERASE → + turns overwrite recording on (held ERASE + + toggles)", () => {
    const r = run([...click("RECORD"), ...click("ERASE"), ...click("PLUS")]);
    expect(r.state.overwrite).toBe(true);
    expect(lastStatus(r.effects)).toBe("overwriteOn");
    expect(ofType(r.effects, "setLength")).toEqual([]);
    const off = run([down("ERASE"), ...click("PLUS"), up("ERASE")], r.state);
    expect(off.state.overwrite).toBe(false);
  });

  it("2.12 hold RECORD + pad while stopped writes at the step cursor, not step 0", () => {
    const at = { ...initialPanelState(), stepCursor: 6 };
    const r = run([down("RECORD"), pad("3"), padUp("3"), up("RECORD")], at);
    expect(ofType(r.effects, "writePad")).toEqual([{ type: "writePad", pad: "3", velocity: 100, step: 6 }]);
    expect(r.state.record).toBe("off"); // a hold, not a click: RECORD stays disarmed
    const armed = run([pad("3")], { ...at, record: "armed" });
    expect(ofType(armed.effects, "writePad")[0]?.step).toBe(6);
  });

  it("pads do not write when record is off", () => {
    expect(ofType(run([pad("1")]).effects, "writePad")).toEqual([]);
  });
});

describe("P2 SHIFT + PLAY (4.11)", () => {
  it("4.11 SHIFT + PLAY restarts from the start", () => {
    const r = run([...click("SHIFT"), down("PLAY")], initialPanelState(), { playing: true });
    expect(ofType(r.effects, "transport")).toEqual([{ type: "transport", action: "restart" }]);
    expect(r.state.shiftLatched).toBe(false);
  });

  it("plain PLAY toggles play / stop", () => {
    expect(ofType(run([down("PLAY")]).effects, "transport")).toEqual([{ type: "transport", action: "play" }]);
    expect(ofType(run([down("PLAY")], initialPanelState(), { playing: true }).effects, "transport")).toEqual([
      { type: "transport", action: "stop" },
    ]);
  });
});

describe("P2 ERASE (3.1–3.4, 3.6, 3.10, A10)", () => {
  it("3.1 a plain ERASE click only explains the hold; no legacy brush", () => {
    const r = run(click("ERASE"));
    expect(ofType(r.effects, "legacyPress")).toEqual([]);
    expect(lastStatus(r.effects)).toBe("eraseHint");
  });

  it("3.2 / A10 hold ERASE + pad while playing erases that pad live; release stops it", () => {
    const r = run([down("ERASE"), pad("2"), pad("4")], initialPanelState(), { playing: true });
    expect(r.state.eraseLive).toEqual(["2", "4"]);
    expect(ofType(r.effects, "auditionPad")).toEqual([]);
    expect(run([padUp("2")], r.state).state.eraseLive).toEqual(["4"]);
    expect(run([up("ERASE")], r.state).state.eraseLive).toEqual([]);
  });

  it("3.3 stopped: hold ERASE + pad until TRK clears that pad's notes", () => {
    const r = run([down("ERASE"), pad("7")]);
    expect(ofType(r.effects, "timer")).toEqual([{ type: "timer", id: "eraseTrack:7", ms: 1000 }]);
    const fired = run([timer("eraseTrack:7")], r.state);
    expect(ofType(fired.effects, "clearPadTrack")).toEqual([{ type: "clearPadTrack", pad: "7" }]);
    expect(lastDisplay(fired.effects)).toBe("TRK");
  });

  it("3.3 releasing early cancels (no clear)", () => {
    const r = run([down("ERASE"), pad("7"), padUp("7")]);
    expect(ofType(r.effects, "cancelTimer")).toContainEqual({ type: "cancelTimer", id: "eraseTrack:7" });
    expect(ofType(run([timer("eraseTrack:7")], r.state).effects, "clearPadTrack")).toEqual([]);
  });

  it("3.4 hold ERASE + GROUP until PTN clears the pattern and does not switch group", () => {
    const r = run([down("ERASE"), group("B")]);
    expect(ofType(r.effects, "selectGroup")).toEqual([]);
    const fired = run([timer("erasePattern")], r.state);
    expect(ofType(fired.effects, "clearPattern")).toEqual([{ type: "clearPattern" }]);
    expect(lastDisplay(fired.effects)).toBe("PTN");
    const early = run([{ type: "groupUp", group: "B" }, timer("erasePattern")], r.state);
    expect(ofType(early.effects, "clearPattern")).toEqual([]);
  });

  it("3.6 hold ERASE + SOUND until SND clears the selected pad's local sample only (近似)", () => {
    const sel = run([pad("4"), padUp("4")]).state;
    const r = run([down("ERASE"), down("SOUND")], sel);
    expect(lastStatus(r.effects)).toBe("soundDeleteHold");
    expect(lastDisplay(r.effects)).toBe("Snd");
    expect(ofType(r.effects, "clearLocalSample")).toEqual([]);
    const done = run([timer("eraseSound")], r.state);
    expect(ofType(done.effects, "clearLocalSample")).toEqual([{ type: "clearLocalSample", label: "A4" }]);
    expect(done.effects.map((e) => e.type).sort()).toEqual(["clearLocalSample", "screen"]);
    // Released early: nothing is cleared.
    const early = run([down("ERASE"), down("SOUND"), up("SOUND"), timer("eraseSound")], sel);
    expect(ofType(early.effects, "clearLocalSample")).toEqual([]);
  });

  it("3.10 SHIFT + ERASE opens the local SYSTEM menu (近似; no page change, nothing sent)", () => {
    const r = run([...click("SHIFT"), ...click("ERASE")]);
    expect(r.state.mode.kind).toBe("SYSTEM");
    expect(r.effects.map((e) => e.type)).not.toContain("selectView");
    expect(r.state.shiftLatched).toBe(false);
  });
});

describe("P2 SHIFT + GROUP (4.1–4.4, 4.6)", () => {
  it("4.1 SHIFT + A = new empty pattern, cursor back to 1.1.1", () => {
    const r = run([...click("SHIFT"), group("A")], { ...initialPanelState(), stepCursor: 9 });
    expect(ofType(r.effects, "newPattern")).toEqual([{ type: "newPattern" }]);
    expect(r.state.stepCursor).toBe(0);
    expect(ofType(r.effects, "selectGroup")).toEqual([]);
  });

  it("4.2 SHIFT + B = undo; nothing to undo says so", () => {
    expect(ofType(run([...click("SHIFT"), group("B")]).effects, "undo")).toEqual([{ type: "undo" }]);
    const none = run([...click("SHIFT"), group("B")], initialPanelState(), { canUndo: false });
    expect(ofType(none.effects, "undo")).toEqual([]);
    expect(lastStatus(none.effects)).toBe("undoEmpty");
  });

  it("4.3 SHIFT + C once = bar under the cursor, twice = whole pattern", () => {
    const at = { ...initialPanelState(), stepCursor: 20 };
    const once = run([...click("SHIFT"), group("C")], at);
    expect(ofType(once.effects, "copy")).toEqual([{ type: "copy", scope: "bar", bar: 1 }]);
    const twice = run(
      [{ type: "groupUp", group: "C" }, ...click("SHIFT"), [group("C"), { now: 500 }]],
      once.state,
    );
    expect(ofType(twice.effects, "copy")[0]?.scope).toBe("pattern");
    const late = run(
      [{ type: "groupUp", group: "C" }, ...click("SHIFT"), [group("C"), { now: COPY_DOUBLE_MS + 10 }]],
      once.state,
    );
    expect(ofType(late.effects, "copy")[0]?.scope).toBe("bar");
  });

  it("4.4 SHIFT + D pastes at the bar under the cursor", () => {
    const r = run([...click("SHIFT"), group("D")], { ...initialPanelState(), stepCursor: 17 });
    expect(ofType(r.effects, "paste")).toEqual([{ type: "paste", bar: 1 }]);
  });

  it("4.6 hold pad + SHIFT + C / D copies / pastes that pad only (keyboard SHIFT held)", () => {
    const r = run([down("SHIFT", "keyboard"), pad("4", "keyboard"), group("C")]);
    expect(ofType(r.effects, "copy")).toEqual([{ type: "copy", scope: "pad", bar: 0, pad: "4" }]);
    const p = run([down("SHIFT", "keyboard"), pad("9", "keyboard"), group("D")]);
    expect(ofType(p.effects, "paste")).toEqual([{ type: "paste", bar: 0, pad: "9" }]);
  });

  it("4.6 with the mouse latch: SHIFT click, hold pad, then C still copies the pad", () => {
    const r = run([...click("SHIFT"), pad("4"), group("C")]);
    expect(ofType(r.effects, "copy")[0]).toMatchObject({ scope: "pad", pad: "4" });
  });

  it("4.5 SOUND mode SHIFT + C copies the pad sound, not the pattern bar (P5)", () => {
    const sound = { ...initialPanelState(), mode: { kind: "SOUND" as const } };
    const r = run([...click("SHIFT"), group("C")], sound);
    expect(ofType(r.effects, "copy")).toEqual([]);
    expect(lastStatus(r.effects)).toBe("soundCopyPad");
  });

  it("plain GROUP still selects the group", () => {
    expect(ofType(run([group("C")]).effects, "selectGroup")).toEqual([{ type: "selectGroup", group: "C" }]);
  });
});

describe("P2 nudge, step velocity / length (4.8–4.10)", () => {
  it("4.8 SHIFT + pad + −/+ nudges that pad's note at the cursor", () => {
    const at = { ...initialPanelState(), stepCursor: 4 };
    const r = run([down("SHIFT", "keyboard"), pad("1", "keyboard"), down("PLUS", "keyboard")], at);
    expect(ofType(r.effects, "nudge")).toEqual([{ type: "nudge", pad: "1", step: 4, delta: 1 }]);
    expect(r.state.stepCursor).toBe(4);
  });

  it("4.9 SHIFT + X on a step = step velocity (9 levels, 近似)", () => {
    const grabbed = run([down("SHIFT", "keyboard"), { type: "knobGrab", knob: "x" }], {
      ...initialPanelState(),
      stepCursor: 2,
    });
    const binding = knobBinding(grabbed.state, { ...baseCtx, stepInfo: { level: 5, length: 1 } }, "x");
    expect(binding).toMatchObject({ label: "stepVelocity", min: 1, max: 9, value: 5, approx: true });
    const r = run([{ type: "knobSet", knob: "x", value: 8 }], grabbed.state);
    expect(ofType(r.effects, "stepVelocity")).toEqual([{ type: "stepVelocity", step: 2, level: 8 }]);
  });

  it("4.10 SHIFT + Y on a step = step length (whole steps, 近似)", () => {
    const grabbed = run([...click("SHIFT"), { type: "knobGrab", knob: "y" }]);
    expect(knobBinding(grabbed.state, baseCtx, "y")?.label).toBe("stepLength");
    const r = run([{ type: "knobSet", knob: "y", value: 3 }], grabbed.state);
    expect(ofType(r.effects, "stepLength")).toEqual([{ type: "stepLength", step: 0, length: 3 }]);
  });

  it("without SHIFT, X / Y in MAIN keep their P1 meaning", () => {
    const grabbed = run([{ type: "knobGrab", knob: "x" }]);
    expect(knobBinding(grabbed.state, baseCtx, "x")?.label).toBe("inputGain");
  });
});

describe("P2 timing correct (8.8–8.11, A9)", () => {
  it("8.8 SHIFT + TIMING enters timing correct", () => {
    const r = run([...click("SHIFT"), ...click("TIMING")]);
    expect(r.state.mode.kind).toBe("TIMING_CORRECT");
    expect(lastStatus(r.effects)).toBe("timingCorrect");
  });

  it("8.9 / 8.10 pad in timing correct = quantize (近似: already on the grid)", () => {
    const tc = { ...initialPanelState(), mode: { kind: "TIMING_CORRECT" as const } };
    for (const playing of [false, true]) {
      const r = run([pad("3")], tc, { playing });
      expect(lastStatus(r.effects)).toBe("quantizePad");
      expect(ofType(r.effects, "writePad")).toEqual([]);
    }
  });

  it("8.11 hold pad + −/+ in timing correct moves the pad's track one step", () => {
    const tc = { ...initialPanelState(), mode: { kind: "TIMING_CORRECT" as const } };
    const r = run([pad("3"), ...click("MINUS")], tc);
    expect(ofType(r.effects, "shiftTrack")).toEqual([{ type: "shiftTrack", pad: "3", delta: -1 }]);
  });

  it("MAIN leaves timing correct", () => {
    const tc = { ...initialPanelState(), mode: { kind: "TIMING_CORRECT" as const } };
    expect(run(click("MAIN"), tc).state.mode.kind).toBe("MAIN");
  });
});

describe("P2 hold GROUP + −/+ / digits (6.5, 近似)", () => {
  it("hold GROUP + −/+ steps through patterns", () => {
    const r = run([group("B"), ...click("PLUS"), ...click("MINUS")]);
    expect(ofType(r.effects, "selectPattern")).toEqual([
      { type: "selectPattern", delta: 1 },
      { type: "selectPattern", delta: -1 },
    ]);
    expect(r.state.stepCursor).toBe(0);
  });

  it("hold GROUP + digits types a pattern number, committed on release (or ENTER); pads stay silent", () => {
    const r = run([group("A"), pad("1"), padUp("1"), pad("2"), padUp("2")]);
    expect(ofType(r.effects, "auditionPad")).toEqual([]);
    expect(r.state.patternEntry).toBe("12");
    const released = run([{ type: "groupUp", group: "A" }], r.state);
    expect(ofType(released.effects, "selectPattern")).toEqual([{ type: "selectPattern", index: 12 }]);
    expect(released.state.patternEntry).toBe("");
    const enter = run([group("A"), pad("3"), pad("Enter")]);
    expect(ofType(enter.effects, "selectPattern")).toEqual([{ type: "selectPattern", index: 3 }]);
  });
});

describe("P2 transport stopped elsewhere", () => {
  it("recording ends when playback stops outside the panel; armed stays armed", () => {
    const rec = run([timer("transportStopped")], { ...initialPanelState(), record: "recording" });
    expect(rec.state.record).toBe("off");
    const armed = run([timer("transportStopped")], { ...initialPanelState(), record: "armed" });
    expect(armed.state.record).toBe("armed");
  });
});
