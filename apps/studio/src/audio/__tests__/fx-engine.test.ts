import { afterEach, describe, expect, it, vi } from "vitest";
import { BrowserSynth } from "../browser-synth";
import {
  chorusSettings,
  compressorSettings,
  delaySettings,
  distortionSettings,
  FX_EFFECTS,
  FxEngine,
  filterSettings,
  PUNCH_FX,
  punchSpec,
  reverbSettings,
} from "../fx-engine";
import { createFullFakeAudio } from "./fake-audio";

const MIX = {
  gain: 1,
  pan: 0,
  lpfHz: 20000,
  hpfHz: 20,
  semitones: 0,
  velocityScale: 1,
  attack: 0,
  releaseScale: 1,
};

describe("fx-engine (P6, 近似)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("11.3: each of the six effects maps X / Y to its two manual parameters", () => {
    expect(FX_EFFECTS).toEqual(["delay", "reverb", "distortion", "chorus", "filter", "compressor"]);
    // delay: X length, Y feedback
    expect(delaySettings(100, 0).time).toBeGreaterThan(delaySettings(0, 0).time);
    expect(delaySettings(0, 100).feedback).toBeGreaterThan(delaySettings(0, 0).feedback);
    // reverb: X length (room size), Y colour darker / brighter
    expect(reverbSettings(100, 50).seconds).toBeGreaterThan(reverbSettings(0, 50).seconds);
    expect(reverbSettings(50, 10).tone).toBe("lowpass");
    expect(reverbSettings(50, 90).tone).toBe("highpass");
    // distortion: X drive, Y colour
    expect(distortionSettings(100, 0).drive).toBeGreaterThan(distortionSettings(0, 0).drive);
    expect(distortionSettings(0, 100).colorHz).toBeGreaterThan(distortionSettings(0, 0).colorHz);
    // chorus: X rate, Y feedback
    expect(chorusSettings(100, 0).rateHz).toBeGreaterThan(chorusSettings(0, 0).rateHz);
    expect(chorusSettings(0, 100).feedback).toBeGreaterThan(chorusSettings(0, 0).feedback);
    // filter: left cuts highs (LPF), right cuts lows (HPF), Y resonance
    expect(filterSettings(10, 0).type).toBe("lowpass");
    expect(filterSettings(90, 0).type).toBe("highpass");
    expect(filterSettings(90, 100).q).toBeGreaterThan(filterSettings(90, 0).q);
    // compressor: X drive, Y speed (faster = shorter attack)
    expect(compressorSettings(100, 0).preGain).toBeGreaterThan(compressorSettings(0, 0).preGain);
    expect(compressorSettings(0, 100).attack).toBeLessThan(compressorSettings(0, 0).attack);
  });

  it("11.2: one send effect at a time — selecting another rebuilds the bus", () => {
    const fake = createFullFakeAudio();
    const ctx = new fake.FakeAudioContext() as unknown as AudioContext;
    const fx = new FxEngine(ctx, () => 120);
    expect(fx.effect).toBe("delay");
    expect(fake.ofKind("delay")).toHaveLength(1);
    fx.select("reverb", 50, 50);
    expect(fx.effect).toBe("reverb");
    const conv = fake.ofKind("convolver")[0];
    expect(conv?.buffer).toBeTruthy();
    // The bus input now feeds the convolver only.
    expect(fx.busIn.connect).toHaveBeenLastCalledWith(conv);
    for (const e of FX_EFFECTS) fx.select(e, 30, 70);
    expect(fx.params).toEqual([30, 70]);
  });

  it("11.4: 12 punch-in FX — FX+1 is beat repeat (documented), the rest 推定; they stack", () => {
    expect(PUNCH_FX).toHaveLength(12);
    expect(punchSpec("1")).toMatchObject({ kind: "repeat", documented: true });
    expect(PUNCH_FX.filter((p) => p.documented)).toHaveLength(1);
    expect(PUNCH_FX.some((p) => p.kind === "tapestop")).toBe(true);
    const fake = createFullFakeAudio();
    const ctx = new fake.FakeAudioContext() as unknown as AudioContext;
    const fx = new FxEngine(ctx, () => 120);
    fx.setPunches([
      { pad: "4", amount: 1 },
      { pad: "1", amount: 0.5 },
    ]);
    expect(fx.punches).toHaveLength(2);
    // Beat repeat at 120 BPM, pad 1 = half a beat = 0.25 s loop.
    expect(fake.ofKind("delay").some((d) => (d.delayTime as { value: number }).value === 0.25)).toBe(true);
    fx.setPunches([]);
    expect(fx.punchIn.connect).toHaveBeenLastCalledWith(fx.punchOut);
  });

  it("BrowserSynth: FX send per group, solo, output compressor and note-triggered sidechain (local audio)", () => {
    const fake = createFullFakeAudio();
    vi.stubGlobal("AudioContext", fake.FakeAudioContext);
    const synth = new BrowserSynth();
    synth.enable();
    for (const g of ["A", "B"]) synth.setGroupMix(g, MIX);
    synth.trigger("kick", 100, undefined, "A1");
    synth.trigger("kick", 100, undefined, "B1");
    // FX send 60 on A → strip send gain 0.6, bus wired in.
    synth.setFxSend("A", 60);
    expect(synth.getFxSend("A")).toBe(60);
    const sends = fake.ofKind("gain").filter((g) => (g.gain as { value: number }).value === 0.6);
    expect(sends).toHaveLength(1);
    synth.setFx("filter", 80, 20);
    expect(synth.getFx()).toEqual({ effect: "filter", x: 80, y: 20 });
    // Solo A: group B's strip mute gain drops to 0.
    synth.setSolo(["A"]);
    expect(synth.getSolo()).toEqual(["A"]);
    const muted = fake.ofKind("gain").filter((g) => (g.gain as { value: number }).value === 0);
    expect(muted.length).toBeGreaterThanOrEqual(1);
    synth.setSolo([]);
    // Output compressor drive.
    synth.setOutputCompressor(100, 100);
    expect(synth.getOutputCompressor()).toEqual({ drive: 100, speed: 100 });
    // Sidechain A1 → B: a note of A1 schedules a duck on B's duck gain.
    synth.setSidechain({ source: "A1", dest: "B", length: 50, shape: 50 });
    const before = fake
      .ofKind("gain")
      .flatMap((g) =>
        (g.gain as { setValueAtTime: { mock: { calls: unknown[] } } }).setValueAtTime.mock.calls.filter(
          (c) => (c as number[])[0] === 0.1,
        ),
      );
    synth.trigger("kick", 100, undefined, "A1");
    const after = fake
      .ofKind("gain")
      .flatMap((g) =>
        (g.gain as { setValueAtTime: { mock: { calls: unknown[] } } }).setValueAtTime.mock.calls.filter(
          (c) => (c as number[])[0] === 0.1,
        ),
      );
    expect(after.length).toBeGreaterThan(before.length);
  });

  it("BrowserSynth: a local pad buffer (panel sample) plays instead of the kit sound", () => {
    const fake = createFullFakeAudio();
    vi.stubGlobal("AudioContext", fake.FakeAudioContext);
    const synth = new BrowserSynth();
    synth.enable();
    const buf = { duration: 0.5 } as AudioBuffer;
    synth.setLocalPadBuffer("A3", buf);
    synth.trigger("kick", 100, undefined, "A3");
    expect(fake.ofKind("source").at(-1)?.buffer).toBe(buf);
    expect(synth.getPadBuffer("A3")).toBe(buf);
    synth.setLocalPadBuffer("A3", null);
    expect(synth.getLocalPadBuffer("A3")).toBeUndefined();
  });
});
