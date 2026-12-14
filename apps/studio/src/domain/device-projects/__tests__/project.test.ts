import { describe, expect, it } from "vitest";
import {
  buildFixturePpak,
  buildFixtureProjectTar,
  buildFixtureStudioBackup,
  FIXTURE_AUTOMATION,
  FIXTURE_BPM,
  FIXTURE_EVENTS,
  HAT_SLOT,
  KICK_SLOT,
} from "../__fixtures__/build-fixture";
import { openArchive } from "../archive";
import { decodePattern, decodeProject, findPad, findPattern, padMidiNote } from "../project";
import { readTar, writeTar } from "../tar";

interface NodeFsLike {
  existsSync: (filePath: string) => boolean;
  readFileSync: (filePath: string) => Uint8Array;
  writeFileSync: (filePath: string, data: Uint8Array) => void;
}

// Same dynamic-import shim as learn/compiler.test.ts: the app tsconfig has no Node types.
const fsModuleId = "node:fs";
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};

describe("committed fixtures", () => {
  it.each([
    ["minimal-project.tar", buildFixtureProjectTar],
    ["minimal-project.ppak", buildFixturePpak],
  ] as const)("%s is byte-identical to the documented builder", async (file, build) => {
    const fs = (await import(/* @vite-ignore */ fsModuleId)) as NodeFsLike;
    const target = `${(import.meta as { dirname?: string }).dirname}/../__fixtures__/${file}`;
    const built = build();
    if (env.UPDATE_DEVICE_FIXTURES === "1" || !fs.existsSync(target)) fs.writeFileSync(target, built);
    expect(Array.from(fs.readFileSync(target))).toEqual(Array.from(built));
  });
});

describe("EP TAR dialect", () => {
  it("round-trips members and validates header checksums", () => {
    const tar = writeTar([
      { name: "pads/", directory: true },
      { name: "pads/a/p01", data: new Uint8Array([0, 1, 2]) },
    ]);
    const { members, issues } = readTar(tar);
    expect(issues).toEqual([]);
    expect(members.map((m) => [m.name, m.type, m.data.length])).toEqual([
      ["pads/", "directory", 0],
      ["pads/a/p01", "file", 3],
    ]);
  });

  it("reports a corrupted checksum instead of ignoring it", () => {
    const tar = writeTar([{ name: "scenes", data: new Uint8Array(4) }]);
    tar[0] = "x".charCodeAt(0);
    expect(readTar(tar).issues.join()).toMatch(/checksum/);
  });
});

describe("decodeProject (fixture)", () => {
  // Decode the builder output; the committed-fixture test above proves it equals the file on disk.
  const project = decodeProject(buildFixtureProjectTar());

  it("reads BPM, the full pad lattice and pad assignments", () => {
    expect(project.issues).toEqual([]);
    expect(project.bpm).toBe(FIXTURE_BPM);
    expect(project.pads).toHaveLength(48);
    const kick = findPad(project, "A", 10);
    expect(kick).toMatchObject({ slot: KICK_SLOT, rootNote: 60, release: 255, amplitude: 100, validity: 0 });
    expect(findPad(project, "A", 7)).toMatchObject({ slot: HAT_SLOT, amplitude: 96 });
    expect(findPad(project, "B", 1)?.slot).toBe(0);
  });

  it("decodes note events and separates fader automation", () => {
    const a01 = findPattern(project, "A", 1);
    expect(a01?.bars).toBe(2);
    expect(a01?.events).toEqual(FIXTURE_EVENTS.map((e) => ({ ...e, flag: 0 })));
    expect(a01?.automation).toEqual([...FIXTURE_AUTOMATION]);
    expect(a01?.unparsed).toEqual([]);
    expect(project.patterns.map((p) => p.member)).toEqual([
      "patterns/a01",
      "patterns/b01",
      "patterns/c01",
      "patterns/d01",
    ]);
  });

  it("reads scenes, time signature and song list", () => {
    expect(project.scenes).toEqual([{ number: 1, patterns: [1, 1, 1, 1], timeSignature: [4, 4] }]);
    expect(project.song).toEqual([1]);
  });

  it("lists settings/scenes as partially unparsed rather than hiding them", () => {
    expect(project.unparsed.map((u) => u.name).sort()).toEqual(["scenes", "settings"]);
  });

  it("maps archive pads to the device MIDI note map", () => {
    expect(padMidiNote("A", 10)).toBe(36);
    expect(padMidiNote("A", 7)).toBe(39);
    expect(padMidiNote("D", 3)).toBe(83);
  });
});

describe("decodePattern: unknown material is surfaced", () => {
  it("flags header mismatches, undecoded record types and bad velocities", () => {
    const data = new Uint8Array([
      0,
      1,
      3,
      7, // header: 3 records claimed, byte 3 unknown
      0,
      0,
      0x08,
      60,
      0,
      1,
      0,
      0, // pad 2, velocity 0
      24,
      0,
      0x03,
      2,
      0,
      0,
      0,
      0, // record type 3: not decoded
    ]);
    const p = decodePattern("B", 2, "patterns/b02", data);
    expect(p.events).toHaveLength(1);
    expect(p.unparsed).toEqual([
      { index: 1, bytes: [24, 0, 3, 2, 0, 0, 0, 0], reason: "record type 0x3 not decoded" },
    ]);
    expect(p.issues.join("\n")).toMatch(/byte 3 = 7/);
    expect(p.issues.join("\n")).toMatch(/3 records, member holds 2/);
    expect(p.issues.join("\n")).toMatch(/velocity byte 0/);
  });
});

describe("openArchive", () => {
  it("opens an official .ppak with leading-slash entries", () => {
    const opened = openArchive(buildFixturePpak(), "x.ppak");
    expect(opened.kind).toBe("official-pak");
    expect(opened.projects.map((p) => [p.number, p.label])).toEqual([[1, "P01"]]);
    expect([...opened.samples.keys()].sort((a, b) => a - b)).toEqual([HAT_SLOT, KICK_SLOT]);
    expect(opened.samples.get(KICK_SLOT)?.name).toBe("fixture kick");
    expect(opened.issues).toEqual([]);
  });

  it("opens a Studio backup ZIP and resolves the project number from the manifest", () => {
    const opened = openArchive(buildFixtureStudioBackup(), "EP-133-backup.zip");
    expect(opened.kind).toBe("studio-backup");
    expect(opened.projects[0]?.number).toBe(1);
    expect(opened.projects[0]?.project.bpm).toBe(FIXTURE_BPM);
    expect(opened.samples.size).toBe(2);
  });

  it("opens a bare project .tar", () => {
    const opened = openArchive(buildFixtureProjectTar(), "P07.tar");
    expect(opened.kind).toBe("project-tar");
    expect(opened.projects[0]?.number).toBe(7);
    expect(opened.samples.size).toBe(0);
  });
});
