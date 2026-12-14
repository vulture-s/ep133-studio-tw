import { describe, expect, it } from "vitest";
import { buildFixtureProjectTar, FIXTURE_BPM, FIXTURE_EVENTS } from "../__fixtures__/build-fixture";
import { encodeMidi, parseMidi } from "../midi";
import { type DecodedProject, decodeProject, findPattern, padMidiNote } from "../project";
import { buildTimeline } from "../timeline";

function fixture(): DecodedProject {
  return decodeProject(buildFixtureProjectTar());
}

describe("MIDI export round-trip", () => {
  it("pattern A01: note count, tick positions, BPM and 4/4 survive encode → parse", () => {
    const timeline = buildTimeline(fixture(), { kind: "pattern", group: "A", index: 1 });
    const midi = parseMidi(encodeMidi(timeline, "pad"));
    expect(midi.format).toBe(1);
    expect(midi.ppq).toBe(96);
    expect(midi.bpm).toBe(FIXTURE_BPM);
    expect(midi.timeSignature).toEqual([4, 4]);
    expect(midi.tracks.map((t) => t.name)).toEqual(["EP-133", "Group A"]);
    const notes = midi.tracks[1]?.notes ?? [];
    expect(notes).toHaveLength(FIXTURE_EVENTS.length);
    expect(notes.map((n) => n.tick)).toEqual(FIXTURE_EVENTS.map((e) => e.tick));
    expect(notes.map((n) => n.velocity)).toEqual(FIXTURE_EVENTS.map((e) => e.velocity));
    expect(notes.map((n) => n.note)).toEqual(FIXTURE_EVENTS.map((e) => padMidiNote("A", e.pad)));
    expect(notes.map((n) => n.duration)).toEqual(FIXTURE_EVENTS.map((e) => e.duration));
    expect(midi.tracks[1]?.endTick).toBe(2 * 384);
  });

  it("pitch mode writes the event note bytes", () => {
    const timeline = buildTimeline(fixture(), { kind: "pattern", group: "A", index: 1 });
    const notes = parseMidi(encodeMidi(timeline, "pitch")).tracks[1]?.notes ?? [];
    expect(notes.map((n) => n.note)).toEqual(FIXTURE_EVENTS.map((e) => e.note));
  });

  it("scene: one track per group, shorter patterns loop, time signature from the scene", () => {
    const project = fixture();
    const b01 = findPattern(project, "B", 1);
    if (!b01) throw new Error("fixture lacks B01");
    b01.events.push({ tick: 96, pad: 1, note: 60, velocity: 80, duration: 12, flag: 0 });
    const scene = project.scenes[0];
    if (!scene) throw new Error("fixture lacks scene 1");
    scene.timeSignature = [3, 4];
    const timeline = buildTimeline(project, { kind: "scene", number: 1 });
    // A01 is 2 bars of 3/4 = 576 ticks: only events before tick 576 remain.
    expect(timeline.lengthTicks).toBe(576);
    const midi = parseMidi(encodeMidi(timeline));
    expect(midi.timeSignature).toEqual([3, 4]);
    expect(midi.tracks.map((t) => t.name)).toEqual(["EP-133", "Group A", "Group B", "Group C", "Group D"]);
    const a = midi.tracks[1]?.notes ?? [];
    expect(a.map((n) => n.tick)).toEqual([0, 192, 384]);
    const b = midi.tracks[2]?.notes ?? [];
    expect(b.map((n) => n.tick)).toEqual([96, 96 + 288]); // 1-bar B01 loops twice
    expect(b.every((n) => n.channel === 1)).toBe(true);
    expect(timeline.warnings.join()).toMatch(/automation/);
  });
});
