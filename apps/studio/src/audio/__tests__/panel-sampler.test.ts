import { afterEach, describe, expect, it, vi } from "vitest";
import {
  chopPoints,
  estimateBpm,
  PanelSampler,
  SAMPLE_SOURCES,
  sliceBuffer,
  thresholdLevel,
  trimToThreshold,
} from "../panel-sampler";
import { bufferOf, createFullFakeAudio } from "./fake-audio";

const RATE = 8000;

/** Clicks every `60 / bpm` s for `seconds`. */
function clicks(bpm: number, seconds: number, rate = RATE): Float32Array {
  const data = new Float32Array(Math.round(seconds * rate));
  const every = (60 / bpm) * rate;
  for (let t = 0; t < data.length; t += every) {
    const at = Math.round(t);
    for (let i = 0; i < 80 && at + i < data.length; i++) data[at + i] = 0.9 * (1 - i / 80);
  }
  return data;
}

describe("panel sampler (P6, local only)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("12.3: the manual's 9 sources — only the browser mic and resample (mono / stereo) are possible", () => {
    expect(SAMPLE_SOURCES).toHaveLength(9);
    expect(SAMPLE_SOURCES.filter((s) => s.possible).map((s) => s.id)).toEqual([
      "mic",
      "resample",
      "resampleStereo",
    ]);
    expect(SAMPLE_SOURCES.find((s) => s.id === "resample")?.code).toBe("RSP");
  });

  it("12.4: Y threshold drops the silence before the first loud sample", () => {
    const quiet = new Float32Array([0.001, 0.002, 0.5, 0.1]);
    expect(Array.from(trimToThreshold([quiet], thresholdLevel(0), 100))).toHaveLength(4);
    expect(trimToThreshold([quiet], thresholdLevel(60), 100)[0]).toBeCloseTo(0.5);
    expect(trimToThreshold([quiet], 0.9, 100)).toHaveLength(0);
  });

  it("12.2: records the mic while held (getUserMedia) and returns a local buffer", async () => {
    const fake = createFullFakeAudio();
    const ctx = new fake.FakeAudioContext() as unknown as AudioContext;
    const stop = vi.fn();
    const getUserMedia = vi.fn().mockResolvedValue({ getTracks: () => [{ stop }] });
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
    const sampler = new PanelSampler(
      () => ctx,
      () => null,
    );
    await sampler.start({ source: "mic", inputLevel: 50, threshold: 0 });
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    const proc = fake.ofKind("processor")[0] as unknown as {
      onaudioprocess: (e: unknown) => void;
    };
    proc.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array([0.2, 0.3]) } });
    const buf = await sampler.stop();
    expect(buf?.length).toBe(2);
    expect(stop).toHaveBeenCalled();
  });

  it("12.2: a denied mic or an impossible source is refused with a reason", async () => {
    const fake = createFullFakeAudio();
    const ctx = new fake.FakeAudioContext() as unknown as AudioContext;
    vi.stubGlobal("navigator", {
      mediaDevices: { getUserMedia: vi.fn().mockRejectedValue(new Error("no")) },
    });
    const sampler = new PanelSampler(
      () => ctx,
      () => null,
    );
    await expect(sampler.start({ source: "mic", inputLevel: 50, threshold: 0 })).rejects.toBe("denied");
    await expect(sampler.start({ source: "usb", inputLevel: 50, threshold: 0 })).rejects.toBe(
      "impossibleSource",
    );
    vi.stubGlobal("navigator", {});
    await expect(sampler.start({ source: "mic", inputLevel: 50, threshold: 0 })).rejects.toBe("unsupported");
  });

  it("12.6: resample records the synth output node", async () => {
    const fake = createFullFakeAudio();
    const ctx = new fake.FakeAudioContext() as unknown as AudioContext;
    const out = ctx.createGain();
    const sampler = new PanelSampler(
      () => ctx,
      () => out,
    );
    await sampler.start({ source: "resample", inputLevel: 50, threshold: 0 });
    expect(out.connect).toHaveBeenCalled();
    expect(sampler.recording).toBe(true);
    await sampler.cancel();
    expect(sampler.recording).toBe(false);
  });

  it("7.6: tempo estimate finds the pulse of a click track (近似)", () => {
    expect(estimateBpm(clicks(120, 8), RATE)).toBeGreaterThanOrEqual(119);
    expect(estimateBpm(clicks(120, 8), RATE)).toBeLessThanOrEqual(121);
    const bpm90 = estimateBpm(clicks(90, 8), RATE);
    expect(bpm90 === 90 || bpm90 === 180).toBe(true);
    expect(estimateBpm(new Float32Array(RATE * 4), RATE)).toBeNull();
  });

  it("12.7: equal chop = even slices; attack chop = transients; slices copy a local buffer", () => {
    expect(chopPoints(null, RATE, 4, "equal")).toEqual([0, 0.25, 0.5, 0.75]);
    const data = clicks(120, 2); // hits at 0, 0.5, 1.0, 1.5 s
    const pts = chopPoints(data, RATE, 4, "attack");
    expect(pts).toHaveLength(4);
    expect(pts[1]).toBeCloseTo(0.25, 1);
    const fake = createFullFakeAudio();
    const ctx = new fake.FakeAudioContext() as unknown as AudioContext;
    const slice = sliceBuffer(ctx, bufferOf(data), 0.5, 0.75);
    expect(slice.length).toBe(Math.floor(0.75 * data.length) - Math.floor(0.5 * data.length));
  });
});
