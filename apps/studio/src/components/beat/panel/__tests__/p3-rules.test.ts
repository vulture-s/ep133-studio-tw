import type { PadKey } from "@ep133/core/device";
import { describe, expect, it } from "vitest";
import { KEYS_MAX_NOTE, KEYS_SAMPLE_ROOT, keysNote, repeatIntervalMs, SCALES } from "../p3-rules";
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
const pad = (p: PadKey, velocity = 100): PanelEvent => ({
  type: "padDown",
  pad: p,
  velocity,
  source: "pointer",
});
const padUp = (p: PadKey): PanelEvent => ({ type: "padUp", pad: p });
const tapPad = (p: PadKey): PanelEvent[] => [pad(p), padUp(p)];
const timer = (id: string): PanelEvent => ({ type: "timer", id });
const ofType = <T extends PanelEffect["type"]>(effects: PanelEffect[], type: T) =>
  effects.filter((e): e is Extract<PanelEffect, { type: T }> => e.type === type);
const lastScreen = (effects: PanelEffect[]) => ofType(effects, "screen").at(-1);

/** Select pad A5, enter KEYS mode. */
const keysOn = (): PanelState => run([...tapPad("5"), ...click("KEYS")]).state;

describe("P3 — KEYS (§9.3, §12.2, whats-new)", () => {
  it("9.1 select a pad then KEYS: the 12 pads play that pad's sound at 12 pitches; KEYS again exits", () => {
    const s = keysOn();
    expect(s.keys).toBe(true);
    expect(s.keysSource).toEqual({ group: "A", pad: "5" });

    const played = run([...tapPad("."), ...tapPad("0"), ...tapPad("9")], s);
    expect(ofType(played.effects, "auditionPad")).toEqual([]);
    const keys = ofType(played.effects, "auditionKeys");
    expect(keys.map((k) => `${k.group}${k.pad}`)).toEqual(["A5", "A5", "A5"]);
    // Default: chromatic from C3 (the sample's own pitch), pad order . 0 ENTER 1 … 9 (推定).
    expect(keys.map((k) => k.semitones)).toEqual([0, 1, 11]);
    expect(keys.map((k) => k.note)).toEqual([KEYS_SAMPLE_ROOT, KEYS_SAMPLE_ROOT + 1, KEYS_SAMPLE_ROOT + 11]);
    expect(keys.map((k) => k.key)).toEqual([".", "0", "9"]);

    // Pads pressed in KEYS mode do not change the selected sound.
    expect(played.state.selectedPad).toEqual({ group: "A", pad: "5" });

    const off = run(click("KEYS"), played.state);
    expect(off.state.keys).toBe(false);
    expect(lastScreen(off.effects)?.status).toBe("keysOff");
    expect(ofType(run(tapPad("3"), off.state).effects, "auditionPad")).toEqual([
      { type: "auditionPad", pad: "3", velocity: 100, device: true },
    ]);
  });

  it("9.1 the selected pad keeps its group; nothing pressed yet = pad . of the current group (推定)", () => {
    const s = run([...tapPad("2")], initialPanelState(), { group: "C" }).state;
    const k = run([...click("KEYS"), ...tapPad("1")], s, { group: "A" });
    expect(ofType(k.effects, "auditionKeys")[0]).toMatchObject({ group: "C", pad: "2" });
    const fresh = run([...click("KEYS"), ...tapPad("1")], initialPanelState(), { group: "B" });
    expect(ofType(fresh.effects, "auditionKeys")[0]).toMatchObject({ group: "B", pad: "." });
    expect(lastScreen(run(click("KEYS")).effects)?.status).toBe("keysOn");
  });

  it("9.2 hold KEYS + −/+ = octave (1–5); above B5 the notes repeat the same octave", () => {
    const s = keysOn();
    const r = run([down("KEYS"), ...click("PLUS"), up("KEYS")], s);
    expect(r.state.keysOctave).toBe(4);
    expect(r.state.keys).toBe(true); // a combo, KEYS stays on
    expect(lastScreen(r.effects)?.status).toBe("keysOctave");
    expect(ofType(run(tapPad("."), r.state).effects, "auditionKeys")[0]?.semitones).toBe(12);

    const top = run([down("KEYS"), ...click("PLUS"), ...click("PLUS"), ...click("PLUS"), up("KEYS")], s);
    expect(top.state.keysOctave).toBe(5);
    const low = run([down("KEYS"), ...click("MINUS"), ...click("MINUS"), ...click("MINUS"), up("KEYS")], s);
    expect(low.state.keysOctave).toBe(1);

    // Octave 5 + root B: the upper pads fold back below B5.
    const notes = ([".", "0", "Enter", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as PadKey[]).map((p) =>
      keysNote({ octave: 5, root: 11, scale: 0 }, p),
    );
    expect(Math.max(...notes)).toBeLessThanOrEqual(KEYS_MAX_NOTE);
    expect(notes[0]).toBe(83);
    expect(notes[1]).toBe(72); // 84 → 72: same octave repeats
  });

  it("9.3 hold KEYS + pad = transpose: the pad's position becomes the root", () => {
    const s = keysOn();
    const r = run([down("KEYS"), pad("2"), padUp("2"), up("KEYS")], s);
    // "2" is the 5th pad in pad order → E.
    expect(r.state.keysRoot).toBe(4);
    expect(ofType(r.effects, "auditionKeys")).toEqual([]);
    expect(lastScreen(r.effects)?.status).toBe("keysKey");
    expect(ofType(run(tapPad("."), r.state).effects, "auditionKeys")[0]?.semitones).toBe(4);
  });

  it("9.4 hold KEYS + X = key (12 keys); KEYS released → X is the mode's knob again", () => {
    const held = run([down("KEYS")], keysOn()).state;
    expect(knobBinding(held, baseCtx, "x")).toMatchObject({ label: "key", min: 0, max: 11 });
    const r = run(
      [{ type: "knobGrab", knob: "x" }, { type: "knobSet", knob: "x", value: 7 }, up("KEYS")],
      held,
    );
    expect(r.state.keysRoot).toBe(7);
    expect(r.state.keys).toBe(true);
    expect(lastScreen(r.effects)?.status).toBe("keysKey");
    expect(lastScreen(r.effects)?.display).toBe("6  "); // G (7-seg has no G → 6, 推定)
    expect(knobBinding(r.state, baseCtx, "x")?.label).toBe("inputGain");
  });

  it("9.5 hold KEYS + Y = scale; list has CHR/MAJ/MIN and BLU/H.MI/M.MI; scale pads stay in the scale", () => {
    const codes = SCALES.map((sc) => sc.code);
    for (const code of ["CHR", "MAJ", "MIN", "BLU", "H.MI", "M.MI"]) expect(codes).toContain(code);
    const held = run([down("KEYS")], keysOn()).state;
    expect(knobBinding(held, baseCtx, "y")).toMatchObject({ label: "scale", max: SCALES.length - 1 });
    const blu = codes.indexOf("BLU");
    const r = run(
      [{ type: "knobGrab", knob: "y" }, { type: "knobSet", knob: "y", value: blu }, up("KEYS")],
      held,
    );
    expect(r.state.keysScale).toBe(blu);
    expect(lastScreen(r.effects)?.value).toContain("BLU");
    // Blues C Eb F F# G Bb: pads 7–8 (5, 6) are the 2nd octave Eb, F.
    const semis = ofType(
      run([...tapPad("."), ...tapPad("0"), ...tapPad("5"), ...tapPad("6")], r.state).effects,
      "auditionKeys",
    ).map((k) => k.semitones);
    expect(semis).toEqual([0, 3, 15, 17]);
    // Chromatic (default) = one semitone per pad.
    expect(
      keysNote({ octave: 3, root: 0, scale: 0 }, "9") - keysNote({ octave: 3, root: 0, scale: 0 }, "."),
    ).toBe(11);
  });

  it("9.6 KEYS mode: RECORD + pad writes the selected sound's track (pitch not stored, 近似); ERASE + pad clears it", () => {
    const armed = run(click("RECORD"), run(tapPad("2"), initialPanelState(), { group: "B" }).state).state;
    const k = run(click("KEYS"), armed).state;
    const stopped = run(tapPad("7"), k);
    expect(ofType(stopped.effects, "writePad")).toEqual([
      { type: "writePad", pad: "2", group: "B", velocity: 100, step: 0 },
    ]);
    expect(ofType(stopped.effects, "auditionKeys")).toHaveLength(1);
    expect(lastScreen(stopped.effects)?.status).toBe("keysRecordApprox");

    const live = run(tapPad("7"), { ...k, record: "recording" }, { playing: true });
    expect(ofType(live.effects, "writePad")[0]).toMatchObject({ pad: "2", group: "B", step: "playhead" });

    const erase = run([down("ERASE"), pad("9")], k);
    expect(ofType(erase.effects, "clearPadTrack")).toEqual([]);
    expect(ofType(erase.effects, "timer")).toEqual([{ type: "timer", id: "keysEraseTrack", ms: 1000 }]);
    expect(ofType(erase.effects, "auditionKeys")).toEqual([]);
    const trk = run([timer("keysEraseTrack")], erase.state);
    expect(ofType(trk.effects, "clearPadTrack")).toEqual([{ type: "clearPadTrack", pad: "2", group: "B" }]);
    // Released before TRK: nothing cleared.
    const early = run([padUp("9"), timer("keysEraseTrack")], erase.state);
    expect(ofType(early.effects, "clearPadTrack")).toEqual([]);
    const eraseLive = run([down("ERASE"), pad("9")], k, { playing: true });
    expect(eraseLive.state.keysEraseLive).toBe(true);
    expect(run([up("ERASE")], eraseLive.state).state.keysEraseLive).toBe(false);
  });
});

describe("P3 — note repeat / arpeggio (§10.4.1, whats-new)", () => {
  it("repeat interval follows the TIMING interval and BPM", () => {
    expect(repeatIntervalMs("1/16", 120)).toBe(125);
    expect(repeatIntervalMs("1/8T", 120)).toBeCloseTo(500 / 3, 5);
    expect(repeatIntervalMs("1/4", 60)).toBe(1000);
  });

  it("8.5 hold TIMING + pad: the pad repeats at the interval until released", () => {
    const start = run([down("TIMING"), pad("4")]);
    expect(ofType(start.effects, "auditionPad")).toEqual([
      { type: "auditionPad", pad: "4", velocity: 100, group: "A" },
    ]);
    expect(ofType(start.effects, "timer")).toEqual([{ type: "timer", id: "noteRepeat", ms: 125 }]);
    expect(lastScreen(start.effects)?.status).toBe("noteRepeat");

    const tick = run([timer("noteRepeat")], start.state, { grid: "1/8" });
    expect(ofType(tick.effects, "auditionPad")).toHaveLength(1);
    expect(ofType(tick.effects, "timer")).toEqual([{ type: "timer", id: "noteRepeat", ms: 250 }]);

    const released = run([padUp("4")], tick.state);
    expect(ofType(released.effects, "cancelTimer")).toContainEqual({ type: "cancelTimer", id: "noteRepeat" });
    expect(run([timer("noteRepeat")], released.state).effects).toEqual([]);

    // Releasing TIMING also ends it (推定).
    const byTiming = run([up("TIMING")], start.state);
    expect(byTiming.state.noteRepeat).toEqual([]);
    expect(ofType(byTiming.effects, "cancelTimer")).toContainEqual({ type: "cancelTimer", id: "noteRepeat" });
  });

  it("8.5 while recording, repeats of the current group are written at the playhead", () => {
    const s = { ...initialPanelState(), record: "recording" as const };
    const r = run([down("TIMING"), pad("4"), timer("noteRepeat")], s, { playing: true });
    expect(ofType(r.effects, "writePad")).toEqual([
      { type: "writePad", pad: "4", group: "A", velocity: 100, step: "playhead" },
      { type: "writePad", pad: "4", group: "A", velocity: 100, step: "playhead" },
    ]);
    // Another group shown → not written (whats-new: only the selected group).
    const other = run([timer("noteRepeat")], r.state, { playing: true, group: "B" });
    expect(ofType(other.effects, "writePad")).toEqual([]);
    expect(ofType(other.effects, "auditionPad")[0]).toMatchObject({ pad: "4", group: "A" });
  });

  it("8.6 TIMING → SHIFT + pad latches note repeat; the same combo releases it; leaving TIMING or the group ends it (推定)", () => {
    const latched = run([...click("TIMING"), ...click("SHIFT"), ...tapPad("6")]);
    expect(latched.state.repeatLatched.map((e) => e.pad)).toEqual(["6"]);
    expect(lastScreen(latched.effects)?.status).toBe("noteRepeatLatched");
    expect(ofType(latched.effects, "timer")).toHaveLength(1);
    expect(latched.state.shiftLatched).toBe(false);

    const tick = run([timer("noteRepeat")], latched.state);
    expect(ofType(tick.effects, "auditionPad").map((e) => e.pad)).toEqual(["6"]);
    expect(ofType(tick.effects, "auditionPad")[0]?.device).toBeUndefined();

    // Leaving TIMING mode ends the latch on the next tick.
    const main = run([...click("MAIN"), timer("noteRepeat")], latched.state);
    expect(ofType(main.effects, "auditionPad")).toEqual([]);
    expect(main.state.repeatLatched).toEqual([]);
    // Another group shown ends it too.
    const otherGroup = run([timer("noteRepeat")], latched.state, { group: "B" });
    expect(ofType(otherGroup.effects, "auditionPad")).toEqual([]);
    // Window blur / unmount (releaseAll) ends it at once.
    const blurred = run([{ type: "releaseAll" }], latched.state);
    expect(blurred.state.repeatLatched).toEqual([]);
    expect(ofType(blurred.effects, "cancelTimer")).toContainEqual({ type: "cancelTimer", id: "noteRepeat" });

    // Holding SHIFT with the keyboard works the same.
    const off = run([down("SHIFT", "keyboard"), ...tapPad("6"), up("SHIFT")], tick.state);
    expect(off.state.repeatLatched).toEqual([]);
    expect(lastScreen(off.effects)?.status).toBe("noteRepeatUnlatched");
    expect(ofType(off.effects, "cancelTimer")).toContainEqual({ type: "cancelTimer", id: "noteRepeat" });
  });

  it("8.7 KEYS mode + hold TIMING + several pads = arpeggio in press order", () => {
    const s = keysOn();
    const r = run([down("TIMING"), pad("."), pad("4"), pad("1")], s);
    expect(lastScreen(r.effects)?.status).toBe("arpeggio");
    // The first key sounds at once, the others join the cycle.
    expect(ofType(r.effects, "auditionKeys").map((k) => k.key)).toEqual(["."]);
    let st = r.state;
    const order: string[] = [];
    for (let i = 0; i < 5; i++) {
      const t = run([timer("noteRepeat")], st);
      st = t.state;
      order.push(...ofType(t.effects, "auditionKeys").map((k) => k.key));
    }
    // After "." (pressed first), next is the newest, then press order cycles.
    expect(order).toEqual(["1", ".", "4", "1", "."]);
  });

  it("8.7 arpeggio only for oneshot / legato sounds (play-mode hook; no hook = oneshot)", () => {
    const s = keysOn();
    const ctx = { playModeOf: () => "key" as const };
    const r = run([down("TIMING"), pad("."), pad("4"), timer("noteRepeat")], s, ctx);
    expect(lastScreen(r.effects)?.status).toBe("noteRepeat");
    // KEY play mode: both keys repeat together on every tick.
    const tick = run([timer("noteRepeat")], r.state, ctx);
    expect(ofType(tick.effects, "auditionKeys").map((k) => k.key)).toEqual([".", "4"]);
    const legato = run([down("TIMING"), pad("."), pad("4")], s, { playModeOf: () => "legato" });
    expect(lastScreen(legato.effects)?.status).toBe("arpeggio");
  });

  it("8.5 a lost release (window blur) stops a momentary repeat on the next tick", () => {
    const s = run([down("TIMING"), pad("4")]).state;
    const blurred = run([{ type: "releaseAll" }, timer("noteRepeat")], s);
    expect(ofType(blurred.effects, "auditionPad")).toEqual([]);
    expect(blurred.state.noteRepeat).toEqual([]);
  });

  it("outside KEYS mode several held pads repeat together (no arpeggio)", () => {
    const r = run([down("TIMING"), pad("1"), pad("2"), timer("noteRepeat")]);
    expect(ofType(r.effects, "auditionPad").map((e) => e.pad)).toEqual(["1", "2", "1", "2"]);
  });
});
