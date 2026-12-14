import { describe, expect, it } from "vitest";
import {
  buildFixtureProjectTar,
  buildKickWav,
  FIXTURE_EVENTS,
  KICK_SLOT,
} from "../__fixtures__/build-fixture";
import { decodeProject, findPattern } from "../project";
import {
  type BackupContents,
  composeProjectWithPattern,
  type DryRunSource,
  dryRunRestore,
  patternMemberName,
  planRestore,
} from "../restore-plan";
import { readTar } from "../tar";

function backup(): BackupContents {
  return {
    projects: new Map([[1, buildFixtureProjectTar()]]),
    samples: new Map([[KICK_SLOT, buildKickWav()]]),
  };
}

function fakeDevice(occupied: number[]) {
  const calls: string[] = [];
  const projects = new Map([[2, buildFixtureProjectTar()]]);
  const source: DryRunSource = {
    listSampleSlots: () => {
      calls.push("listSampleSlots");
      return occupied;
    },
    readProject: (n) => {
      calls.push(`readProject:${n}`);
      return projects.get(n) ?? null;
    },
  };
  return { source, calls, projects };
}

describe("planRestore", () => {
  it("plans checkpoint → compose → write → readback → rollback for a pattern into an empty slot", () => {
    const device = {
      occupiedSampleSlots: new Set<number>(),
      projects: new Map([[2, buildFixtureProjectTar()]]),
    };
    const plan = planRestore(backup(), device, [
      { kind: "pattern", sourceProject: 1, group: "A", index: 1, targetProject: 2, targetIndex: 5 },
    ]);
    expect(plan.blocked).toEqual([]);
    expect(plan.steps.map((s) => s.action)).toEqual([
      "checkpoint-read",
      "compose",
      "write",
      "readback-verify",
      "rollback-on-failure",
    ]);
    expect(plan.writes).toEqual(["/projects/P02.tar"]);
    expect(plan.warnings.join()).toMatch(/TARGET project's group A pads/);
  });

  it("refuses non-empty targets", () => {
    const device = { occupiedSampleSlots: new Set([42]), projects: new Map([[2, buildFixtureProjectTar()]]) };
    const plan = planRestore(backup(), device, [
      { kind: "pattern", sourceProject: 1, group: "A", index: 1, targetProject: 2, targetIndex: 1 },
      { kind: "sample", slot: KICK_SLOT, targetSlot: 42 },
      { kind: "sample", slot: KICK_SLOT, targetSlot: 43 },
      { kind: "sample", slot: KICK_SLOT, targetSlot: 43 },
      { kind: "pattern", sourceProject: 1, group: "B", index: 1, targetProject: 2, targetIndex: 9 },
      { kind: "pattern", sourceProject: 1, group: "A", index: 1, targetProject: 3, targetIndex: 9 },
    ]);
    expect(plan.blocked.map((b) => b.item)).toEqual([0, 1, 3, 4, 5]);
    expect(plan.blocked[0]?.reason).toMatch(/already holds notes/);
    expect(plan.blocked[1]?.reason).toMatch(/not empty/);
    expect(plan.blocked[3]?.reason).toMatch(/no notes in patterns\/b01/);
    expect(plan.blocked[4]?.reason).toMatch(/not been read/);
    expect(plan.writes).toEqual(["/sounds/043"]);
  });
});

describe("dryRunRestore (fake transport)", () => {
  it("only reads from the source and reports the would-be writes", () => {
    const { source, calls, projects } = fakeDevice([1, 2, 3]);
    const original = Array.from(projects.get(2) as Uint8Array);
    const result = dryRunRestore(backup(), source, [
      { kind: "pattern", sourceProject: 1, group: "A", index: 1, targetProject: 2, targetIndex: 5 },
      { kind: "sample", slot: KICK_SLOT, targetSlot: 700 },
    ]);
    expect(result.wroteToDevice).toBe(false);
    expect(calls.every((c) => c.startsWith("read") || c.startsWith("list"))).toBe(true);
    expect(Array.from(projects.get(2) as Uint8Array)).toEqual(original);
    expect(result.simulated.map((s) => [s.target, s.verified])).toEqual([
      ["/projects/P02.tar", true],
      ["/sounds/700", true],
    ]);
    expect(result.plan.writes).toEqual(["/projects/P02.tar", "/sounds/700"]);
  });

  it("composes a project whose new pattern equals the source and whose other members are untouched", () => {
    const { source } = fakeDevice([]);
    const items = [
      { kind: "pattern", sourceProject: 1, group: "A", index: 1, targetProject: 2, targetIndex: 5 } as const,
    ];
    const result = dryRunRestore(backup(), source, [...items]);
    expect(result.plan.blocked).toEqual([]);
    // Re-run the composition the dry-run used and inspect it.
    const sourceA01 = readTar(buildFixtureProjectTar()).members.find((m) => m.name === "patterns/a01")
      ?.data as Uint8Array;
    const composed = composeProjectWithPattern(
      buildFixtureProjectTar(),
      patternMemberName("A", 5),
      sourceA01,
    );
    const decoded = decodeProject(composed);
    expect(findPattern(decoded, "A", 5)?.events.map((e) => e.tick)).toEqual(
      FIXTURE_EVENTS.map((e) => e.tick),
    );
    const before = new Map(
      readTar(buildFixtureProjectTar()).members.map((m) => [m.name, Array.from(m.data)]),
    );
    const after = new Map(readTar(composed).members.map((m) => [m.name, Array.from(m.data)]));
    for (const [name, data] of before) expect(after.get(name)).toEqual(data);
    expect([...after.keys()].filter((k) => !before.has(k))).toEqual(["patterns/a05"]);
    expect([...after.keys()].indexOf("patterns/a05")).toBe([...after.keys()].indexOf("patterns/a01") + 1);
  });
});
