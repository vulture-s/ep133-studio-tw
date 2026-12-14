import { unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { buildFixturePpak, FIXTURE_BPM, HAT_SLOT } from "../__fixtures__/build-fixture";
import { openArchive } from "../archive";
import { decodeSamples, RENDER_SAMPLE_RATE, renderTimeline, renderZip } from "../render";
import { buildTimeline } from "../timeline";
import { decodeWav } from "../wav";

function setup() {
  const opened = openArchive(buildFixturePpak(), "fixture.ppak");
  const project = opened.projects[0]?.project;
  if (!project) throw new Error("fixture has no project");
  const { decoded, errors } = decodeSamples(opened.samples);
  expect(errors).toEqual([]);
  return { project, samples: decoded };
}

/** RMS of one channel between two times (seconds). */
function rms(ch: Float32Array, from: number, to: number): number {
  const a = Math.round(from * RENDER_SAMPLE_RATE);
  const b = Math.round(to * RENDER_SAMPLE_RATE);
  let sum = 0;
  for (let i = a; i < b; i++) sum += (ch[i] ?? 0) ** 2;
  return Math.sqrt(sum / Math.max(1, b - a));
}

const secondsPerTick = 60 / (FIXTURE_BPM * 96);

describe("simulated render", () => {
  it("renders exactly the pattern length, one stem per used pad plus a mix", () => {
    const { project, samples } = setup();
    const result = renderTimeline(
      project,
      buildTimeline(project, { kind: "pattern", group: "A", index: 1 }),
      samples,
    );
    // 2 bars of 4/4 at 100 BPM = 4.8 s
    expect(result.frames).toBe(Math.round(4.8 * RENDER_SAMPLE_RATE));
    expect(result.stems.map((s) => `${s.group}${s.pad}`)).toEqual(["A7", "A10"]);
    expect(result.stems.every((s) => s.silentReason === null)).toBe(true);
    expect(result.mix[0]).toHaveLength(result.frames);
  });

  it("puts energy on the kick pad at its hits and nowhere else", () => {
    const { project, samples } = setup();
    const result = renderTimeline(
      project,
      buildTimeline(project, { kind: "pattern", group: "A", index: 1 }),
      samples,
    );
    const kick = result.stems.find((s) => s.pad === 10)?.channels[0] as Float32Array;
    const hat = result.stems.find((s) => s.pad === 7)?.channels[0] as Float32Array;
    const t384 = 384 * secondsPerTick; // 2.4 s
    const t192 = 192 * secondsPerTick; // 1.2 s
    expect(rms(kick, 0, 0.1)).toBeGreaterThan(0.1);
    expect(rms(kick, t384, t384 + 0.1)).toBeGreaterThan(0.1);
    expect(rms(kick, t192, t192 + 0.1)).toBe(0); // kick sample is 0.2 s long: silent by 1.2 s
    expect(rms(hat, t192, t192 + 0.03)).toBeGreaterThan(0.01);
    expect(rms(hat, 0, 0.5)).toBe(0);
  });

  it("stems sum to the mix", () => {
    const { project, samples } = setup();
    const result = renderTimeline(project, buildTimeline(project, { kind: "scene", number: 1 }), samples);
    for (const i of [0, 1000, 57600, 115_200]) {
      const sum = result.stems.reduce((acc, s) => acc + (s.channels[0][i] ?? 0), 0);
      expect(result.mix[0][i]).toBeCloseTo(sum, 6);
    }
  });

  it("keeps a silent stem with a reason when the sample is missing", () => {
    const { project, samples } = setup();
    samples.delete(HAT_SLOT);
    const result = renderTimeline(
      project,
      buildTimeline(project, { kind: "pattern", group: "A", index: 1 }),
      samples,
    );
    const hat = result.stems.find((s) => s.pad === 7);
    expect(hat?.silentReason).toMatch(/slot 100 is not in this backup/);
    expect(result.warnings.join()).toMatch(/Silent stem/);
  });

  it("zips every stem and the mix with simulated file names", () => {
    const { project, samples } = setup();
    const result = renderTimeline(
      project,
      buildTimeline(project, { kind: "pattern", group: "A", index: 1 }),
      samples,
    );
    const files = unzipSync(renderZip(result, "P01", "A01"));
    expect(Object.keys(files).sort()).toEqual([
      "P01_A01_mix_simulated.wav",
      "P01_A01_pad-A07_simulated.wav",
      "P01_A01_pad-A10_simulated.wav",
    ]);
    const mix = decodeWav(files["P01_A01_mix_simulated.wav"] as Uint8Array);
    expect(mix.sampleRate).toBe(RENDER_SAMPLE_RATE);
    expect(mix.channels).toHaveLength(2);
    expect(mix.channels[0]).toHaveLength(result.frames);
  });
});
