import type { GroupId, PadKey } from "@ep133/core/device";
import { describe, expect, it } from "vitest";
import { faderTarget } from "../p4-rules";
import { CHOP_MAX, SAMPLE_TAP_MS } from "../p6-rules";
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
  now: 1000,
  bpm: 120,
  grid: "1/16",
  swing: 50,
  playing: false,
  loop: true,
  steps: 32,
  stepsPerBar: 16,
  maxBars: 64,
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
const down = (control: PanelControl): PanelEvent => ({ type: "controlDown", control, source: "pointer" });
const up = (control: PanelControl): PanelEvent => ({ type: "controlUp", control });
const click = (c: PanelControl): PanelEvent[] => [down(c), up(c)];
const pad = (p: PadKey, velocity = 100): PanelEvent => ({
  type: "padDown",
  pad: p,
  velocity,
  source: "pointer",
});
const padUp = (p: PadKey): PanelEvent => ({ type: "padUp", pad: p });
const group = (g: GroupId): PanelEvent => ({ type: "groupDown", group: g, source: "pointer" });
const groupUp = (g: GroupId): PanelEvent => ({ type: "groupUp", group: g });
const knob = (k: "x" | "y", value: number): PanelEvent[] => [
  { type: "knobGrab", knob: k },
  { type: "knobSet", knob: k, value },
];
const ofType = <T extends PanelEffect["type"]>(effects: PanelEffect[], type: T) =>
  effects.filter((e): e is Extract<PanelEffect, { type: T }> => e.type === type);

describe("P6 rules — FX (§11)", () => {
  it("11.1 FX enters FX mode (playing or stopped, 推定) and arms the current effect", () => {
    const r = run(click("FX"), undefined, { playing: true });
    expect(r.state.mode.kind).toBe("FX");
    expect(ofType(r.effects, "fxSelect")[0]).toMatchObject({ effect: "delay" });
    expect(ofType(r.effects, "legacyPress")).toEqual([]);
    expect(run(click("FX")).state.mode.kind).toBe("FX");
    // 10.7: in FX mode the fader is the group's FX send.
    expect(faderTarget(r.state, baseCtx).kind).toBe("fxSend");
    expect(run([...click("FX"), ...click("MAIN")]).state.mode.kind).toBe("MAIN");
  });

  it("11.2 FX mode −/+ cycles delay → reverb → distortion → chorus → filter → compressor", () => {
    let s = run(click("FX")).state;
    const seen: string[] = [];
    for (let i = 0; i < 6; i++) {
      const r = run(click("PLUS"), s);
      s = r.state;
      seen.push(s.fxEffect);
      expect(ofType(r.effects, "setBpm")).toEqual([]);
    }
    expect(seen).toEqual(["reverb", "distortion", "chorus", "filter", "compressor", "delay"]);
    expect(run(click("MINUS"), s).state.fxEffect).toBe("compressor");
  });

  it("11.3 FX mode X / Y edit the current effect's two parameters (approx), kept per effect", () => {
    const fx = run(click("FX")).state;
    expect(knobBinding(fx, baseCtx, "x")).toMatchObject({ label: "fxDelayLength", approx: true });
    expect(knobBinding(fx, baseCtx, "y")).toMatchObject({ label: "fxDelayFeedback" });
    const r = run([...knob("x", 77), ...knob("y", 12)], fx);
    expect(r.state.fxParams.delay).toEqual([77, 12]);
    expect(ofType(r.effects, "fxSelect").at(-1)).toEqual({ type: "fxSelect", effect: "delay", x: 77, y: 12 });
    const rev = run(click("PLUS"), r.state).state;
    expect(knobBinding(rev, baseCtx, "x")).toMatchObject({ label: "fxReverbLength" });
    expect(run(click("MINUS"), rev).state.fxParams.delay).toEqual([77, 12]);
  });

  it("11.4 hold FX + pads = punch-in FX while held, stackable; velocity = amount (approx)", () => {
    const r = run([down("FX"), pad("1", 127), pad("4", 64)]);
    expect(r.state.punches.map((p) => p.pad)).toEqual(["1", "4"]);
    expect(ofType(r.effects, "punchFx").at(-1)?.punches).toHaveLength(2);
    expect(ofType(r.effects, "auditionPad")).toEqual([]);
    const off1 = run([padUp("1")], r.state);
    expect(off1.state.punches.map((p) => p.pad)).toEqual(["4"]);
    const off = run([up("FX")], off1.state);
    expect(off.state.punches).toEqual([]);
    expect(ofType(off.effects, "punchFx").at(-1)?.punches).toEqual([]);
  });

  it("11.5 hold FX + GROUP while playing = solo (several), released with FX; stopped = select only", () => {
    const r = run([down("FX"), group("A"), groupUp("A"), group("C")], undefined, { playing: true });
    expect(r.state.fxSolo).toEqual(["A", "C"]);
    expect(ofType(r.effects, "fxSolo").at(-1)?.groups).toEqual(["A", "C"]);
    expect(ofType(r.effects, "selectGroup").at(-1)?.group).toBe("C");
    const off = run([up("FX")], r.state, { playing: true });
    expect(ofType(off.effects, "fxSolo").at(-1)?.groups).toEqual([]);
    const stopped = run([down("FX"), group("B")]);
    expect(ofType(stopped.effects, "fxSolo")).toEqual([]);
    expect(ofType(stopped.effects, "selectGroup").at(-1)?.group).toBe("B");
  });

  it("11.6 SHIFT + FX = output: X drive, Y speed of the master compressor", () => {
    const out = run([...click("SHIFT"), ...click("FX")]).state;
    expect(out.mode.kind).toBe("OUTPUT");
    expect(knobBinding(out, baseCtx, "x")).toMatchObject({ label: "outputDrive" });
    const r = run([...knob("x", 60), ...knob("y", 30)], out);
    expect(ofType(r.effects, "outputComp").at(-1)).toEqual({ type: "outputComp", drive: 60, speed: 30 });
  });

  it("11.7 SHIFT + FX → + = sidechain: hold GROUP + pad source, SHIFT + GROUP destination, X length, Y shape", () => {
    const out = run([...click("SHIFT"), ...click("FX")]).state;
    const sc = run(click("PLUS"), out).state;
    expect(sc.mode.kind).toBe("SIDECHAIN");
    const src = run([group("A"), pad("1"), padUp("1"), groupUp("A")], sc);
    expect(src.state.sidechain.source).toBe("A1");
    expect(ofType(src.effects, "selectPattern")).toEqual([]);
    const dest = run([...click("SHIFT"), group("B")], src.state);
    expect(dest.state.sidechain.dest).toBe("B");
    expect(ofType(dest.effects, "newPattern")).toEqual([]);
    const r = run([...knob("x", 70), ...knob("y", 20)], dest.state);
    expect(ofType(r.effects, "sidechain").at(-1)).toEqual({
      type: "sidechain",
      source: "A1",
      dest: "B",
      length: 70,
      shape: 20,
    });
    expect(run(click("MINUS"), sc).state.mode.kind).toBe("OUTPUT");
  });
});

describe("P6 rules — SAMPLE (§10.1) and tempo match (§8.4.2)", () => {
  const sampleMode = () => run(click("SAMPLE")).state;

  it("12.1 SAMPLE enters sample mode (lamp blinks), no Sounds-tab legacy press", () => {
    const r = run(click("SAMPLE"));
    expect(r.state.mode.kind).toBe("SAMPLE");
    expect(ofType(r.effects, "sampleMode")[0]?.on).toBe(true);
    expect(ofType(r.effects, "legacyPress")).toEqual([]);
  });

  it("12.2 hold a pad = record while held; release keeps the take; a short tap on a take = audition", () => {
    const rec = run([pad("3")], sampleMode());
    expect(ofType(rec.effects, "sampleStart")[0]).toMatchObject({
      label: "A3",
      source: "mic",
      handsFree: false,
    });
    expect(ofType(rec.effects, "auditionPad")).toEqual([]);
    const stop = run([[padUp("3"), { now: 1000 + SAMPLE_TAP_MS + 500 }]], rec.state);
    expect(ofType(stop.effects, "sampleStop")[0]?.label).toBe("A3");
    const tap = run([pad("3"), [padUp("3"), { now: 1100 }]], stop.state, { hasLocalSample: () => true });
    expect(ofType(tap.effects, "sampleCancel")).toHaveLength(1);
    expect(ofType(tap.effects, "auditionLocal")[0]).toMatchObject({ group: "A", pad: "3" });
  });

  it("12.3 −/+ walks the manual's 9 sources in order; MIC and RSP (mono / stereo-as-mono) are possible, others refuse with a reason", () => {
    let s = sampleMode();
    const seen: Array<[string | undefined, string | undefined]> = [];
    for (let i = 0; i < 9; i++) {
      const r = run(click("PLUS"), s);
      s = r.state;
      const sc = ofType(r.effects, "screen")[0];
      seen.push([sc?.value, sc?.status]);
    }
    expect(seen).toEqual([
      ["line in mono", "sampleSourceImpossible"],
      ["line in stereo", "sampleSourceImpossible"],
      ["resample mono", "sampleSource"],
      ["resample stereo", "sampleSourceMono"],
      ["line in left mono", "sampleSourceImpossible"],
      ["line in right mono", "sampleSourceImpossible"],
      ["usb mono", "sampleSourceImpossible"],
      ["usb stereo", "sampleSourceImpossible"],
      ["mic", "sampleSource"],
    ]);
    s = run(click("PLUS"), s).state; // line in mono
    const blocked = run([pad("1")], s);
    expect(ofType(blocked.effects, "sampleStart")).toEqual([]);
    expect(ofType(blocked.effects, "screen")[0]?.status).toBe("sampleSourceImpossible");
    s = run([...click("PLUS"), ...click("PLUS")], s).state; // resample mono
    expect(ofType(run([pad("1")], s).effects, "sampleStart")[0]?.source).toBe("resample");
    s = run(click("PLUS"), s).state;
    expect(ofType(run([pad("1")], s).effects, "sampleStart")[0]?.source).toBe("resampleStereo");
  });

  it("12.4 X = input level, Y = threshold (passed to the take)", () => {
    const s = sampleMode();
    expect(knobBinding(s, baseCtx, "x")).toMatchObject({ label: "sampleLevel" });
    const r = run([...knob("x", 70), ...knob("y", 40), pad("2")], s);
    expect(ofType(r.effects, "sampleStart")[0]).toMatchObject({ level: 70, threshold: 40 });
  });

  it("12.5 SHIFT + pad = hands-free (release keeps recording), SAMPLE stops", () => {
    const hf = run([...click("SHIFT"), pad("5"), padUp("5")], sampleMode());
    expect(ofType(hf.effects, "sampleStart")[0]).toMatchObject({ label: "A5", handsFree: true });
    expect(ofType(hf.effects, "sampleStop")).toEqual([]);
    const stop = run(click("SAMPLE"), hf.state);
    expect(ofType(stop.effects, "sampleStop")[0]?.label).toBe("A5");
    expect(stop.state.sampling).toBeNull();
  });

  it("12.6 hands-free + −/+ bars, PLAY resamples pattern length or bars then stops", () => {
    const hf = run([...click("SHIFT"), pad("5"), padUp("5")], sampleMode()).state;
    const pattern = run(click("PLAY"), hf);
    // 32 steps / 16 per bar = 2 bars at 120 BPM = 4000 ms.
    expect(ofType(pattern.effects, "timer").find((t) => t.id === "sampleEnd")?.ms).toBe(4000);
    expect(ofType(pattern.effects, "transport")[0]?.action).toBe("play");
    const bars = run([...click("PLUS"), ...click("PLUS"), ...click("PLUS")], hf);
    expect(bars.state.resampleBars).toBe(3);
    const three = run(click("PLAY"), bars.state);
    expect(ofType(three.effects, "timer").find((t) => t.id === "sampleEnd")?.ms).toBe(6000);
    const end = run([{ type: "timer", id: "sampleEnd" }], three.state);
    expect(ofType(end.effects, "sampleStop")[0]?.label).toBe("A5");
  });

  it("7.6 hold SAMPLE + TEMPO = tempo match while held (approx)", () => {
    const r = run([down("SAMPLE"), down("TEMPO")]);
    expect(ofType(r.effects, "tempoMatch")[0]?.action).toBe("start");
    const done = run([up("TEMPO")], r.state);
    expect(ofType(done.effects, "tempoMatch")[0]?.action).toBe("stop");
    // TEMPO alone is still the tempo mode.
    expect(ofType(run(click("TEMPO")).effects, "tempoMatch")).toEqual([]);
  });
});

describe("P6 rules — CHOP (§10.3)", () => {
  const chop = () => run([pad("2"), padUp("2"), ...click("SHIFT"), ...click("SAMPLE")]).state;

  it("12.7 SHIFT + SAMPLE = chop of the selected pad; GROUP chops into that group", () => {
    const s = chop();
    expect(s.mode.kind).toBe("CHOP");
    expect(s.chop.source).toBe("A2");
    const r = run([group("B")], s);
    expect(ofType(r.effects, "chop")[0]).toEqual({
      type: "chop",
      source: "A2",
      group: "B",
      slices: CHOP_MAX,
      mode: "equal",
    });
  });

  it("12.7 −/+ number of slices; hold GROUP + −/+ toggles equal / attack", () => {
    const s = run([group("C"), groupUp("C")], chop()).state;
    const fewer = run(click("MINUS"), s);
    expect(ofType(fewer.effects, "chop").at(-1)?.slices).toBe(CHOP_MAX - 1);
    const mode = run([group("C"), ...click("PLUS")], fewer.state);
    expect(ofType(mode.effects, "chop").at(-1)?.mode).toBe("attack");
    expect(ofType(mode.effects, "selectPattern")).toEqual([]);
  });

  it("12.7 live chop: pad presses while playing mark the cuts", () => {
    const s = run([group("D"), groupUp("D")], chop()).state;
    const r = run(
      [
        [pad("1"), { now: 2000 }],
        [padUp("1"), { now: 2050 }],
        [pad("2"), { now: 2500 }],
      ],
      s,
      { playing: true },
    );
    expect(ofType(r.effects, "chopLive").at(-1)?.cuts).toEqual([
      { pad: "1", ms: 0 },
      { pad: "2", ms: 500 },
    ]);
    expect(ofType(r.effects, "auditionLocal")[0]).toMatchObject({ group: "A", pad: "2" });
  });

  it("12.7 live chop needs no pattern playback: in CHOP, the first pad starts the source and each press is a cut", () => {
    const r = run(
      [
        [pad("4"), { now: 1000 }],
        [padUp("4"), { now: 1050 }],
        [pad("5"), { now: 1300 }],
      ],
      chop(),
      { playing: false },
    );
    expect(ofType(r.effects, "chopLive").at(-1)?.cuts).toEqual([
      { pad: "4", ms: 0 },
      { pad: "5", ms: 300 },
    ]);
    expect(ofType(r.effects, "auditionLocal")).toHaveLength(1); // the source sample starts once
  });

  it("12.7 X / Y move the selected slice's start / end", () => {
    // After the chop the panel shows group B (selectGroup), so the pad press is B3.
    const s = run([group("B"), groupUp("B"), [pad("3"), { group: "B" }], padUp("3")], chop()).state;
    const ctx = { chopSlice: () => ({ start: 100, end: 200 }) };
    expect(knobBinding(s, { ...baseCtx, ...ctx }, "x")).toMatchObject({ label: "chopStart", value: 100 });
    const r = run(knob("y", 250), s, ctx);
    expect(ofType(r.effects, "chopAdjust")[0]).toEqual({
      type: "chopAdjust",
      label: "B3",
      edge: "end",
      value: 250,
    });
  });
});
