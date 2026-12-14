/**
 * Builds the synthetic test fixture: a minimal, format-legal EP-133 project
 * assembled from kmorrill/ep-series-sysex `docs/project-format.md` and the
 * pattern of its `examples/example-project.json` (both MIT). No real user
 * backup is involved; the two sample WAVs are generated tones.
 *
 * FOR PARSER TESTS ONLY. The `settings` member here is rules-generated; per
 * the format doc's safety invariant 3 such members must never be written to a
 * device. Nothing in this repo writes it anywhere except the fixture files.
 */

import { strToU8, zipSync } from "fflate";
import { writeTar } from "../tar";
import { encodeWav } from "../wav";

export const FIXTURE_BPM = 100;
export const FIXTURE_SAMPLE_RATE = 46875;
export const KICK_SLOT = 421;
export const HAT_SLOT = 100;
export const KICK_FRAMES = 9375; // 0.2 s at 46875 Hz
export const HAT_FRAMES = 2343; // 0.05 s

/** A01 note events (pad numbers are archive pNN numbers). */
export const FIXTURE_EVENTS = [
  { tick: 0, pad: 10, note: 60, velocity: 112, duration: 36 },
  { tick: 192, pad: 7, note: 60, velocity: 96, duration: 24 },
  { tick: 384, pad: 10, note: 60, velocity: 104, duration: 36 },
  { tick: 576, pad: 7, note: 64, velocity: 96, duration: 24 },
] as const;

export const FIXTURE_AUTOMATION = [
  { tick: 0, parameter: 0, value: 8192 },
  { tick: 384, parameter: 0, value: 20480 },
] as const;

function padRecord(slot: number, trimLength: number, amplitude = 100): Uint8Array<ArrayBuffer> {
  const rec = new Uint8Array(26);
  const dv = new DataView(rec.buffer);
  dv.setUint16(1, slot, true);
  dv.setUint32(8, trimLength, true);
  dv.setFloat32(12, 120, true);
  rec[16] = amplitude;
  rec[20] = 255; // release: play-through
  rec[24] = 60; // root note
  return rec;
}

function patternMember(
  bars: number,
  events: readonly { tick: number; pad: number; note: number; velocity: number; duration: number }[],
  automation: readonly { tick: number; parameter: number; value: number }[],
): Uint8Array {
  const records: { tick: number; order: number; bytes: number[] }[] = [];
  for (const e of events) {
    records.push({
      tick: e.tick,
      order: 1,
      bytes: [
        e.tick & 255,
        e.tick >> 8,
        (e.pad - 1) * 8,
        e.note,
        e.velocity,
        e.duration & 255,
        e.duration >> 8,
        0,
      ],
    });
  }
  for (const a of automation) {
    records.push({
      tick: a.tick,
      order: 0,
      bytes: [a.tick & 255, a.tick >> 8, 0x01, a.parameter, 0, a.value & 255, a.value >> 8, 0],
    });
  }
  records.sort((x, y) => x.tick - y.tick || x.order - y.order);
  const out = new Uint8Array(4 + records.length * 8);
  out.set([0, bars, records.length, 0]);
  records.forEach((r, i) => {
    out.set(r.bytes, 4 + i * 8);
  });
  return out;
}

function scenesMember(scenes: [number, number, number, number][], song: number[]): Uint8Array {
  const m = new Uint8Array(712);
  m[5] = 4;
  m[6] = 4;
  for (let i = 0; i < 99; i++) {
    m[7 + i * 6 + 4] = 4;
    m[7 + i * 6 + 5] = 4;
  }
  scenes.forEach((s, i) => {
    m.set(s, 7 + i * 6);
  });
  const trailer = 7 + 99 * 6;
  m[trailer + 3] = scenes.length;
  m[trailer + 11] = song.length;
  m.set(song, trailer + 12);
  return m;
}

function settingsMember(bpm: number): Uint8Array {
  const m = new Uint8Array(222);
  const dv = new DataView(m.buffer);
  dv.setFloat32(4, bpm, true);
  for (let i = 0; i < 48; i++) dv.setFloat32(24 + i * 4, -1, true);
  m[221] = 1;
  return m;
}

export function buildFixtureProjectTar(): Uint8Array<ArrayBuffer> {
  const members: { name: string; data?: Uint8Array; directory?: boolean }[] = [
    { name: "pads/", directory: true },
  ];
  for (const g of ["a", "b", "c", "d"]) {
    members.push({ name: `pads/${g}`, directory: true });
    for (let p = 1; p <= 12; p++) {
      let rec = new Uint8Array(26);
      if (g === "a" && p === 10) rec = padRecord(KICK_SLOT, KICK_FRAMES);
      else if (g === "a" && p === 7) rec = padRecord(HAT_SLOT, HAT_FRAMES, 96);
      else {
        rec[20] = 255;
        rec[24] = 60;
        new DataView(rec.buffer).setFloat32(12, 120, true);
        rec[16] = 100;
      }
      members.push({ name: `pads/${g}/p${String(p).padStart(2, "0")}`, data: rec });
    }
  }
  members.push({ name: "patterns/", directory: true });
  members.push({ name: "patterns/a01", data: patternMember(2, FIXTURE_EVENTS, FIXTURE_AUTOMATION) });
  for (const g of ["b", "c", "d"]) members.push({ name: `patterns/${g}01`, data: patternMember(1, [], []) });
  members.push({ name: "scenes", data: scenesMember([[1, 1, 1, 1]], [1]) });
  members.push({ name: "settings", data: settingsMember(FIXTURE_BPM) });
  return writeTar(members);
}

function tone(frames: number, make: (i: number) => number): Float32Array {
  const out = new Float32Array(frames);
  for (let i = 0; i < frames; i++) out[i] = make(i);
  return out;
}

export function buildKickWav(): Uint8Array<ArrayBuffer> {
  return encodeWav(
    [
      tone(KICK_FRAMES, (i) => {
        const t = i / FIXTURE_SAMPLE_RATE;
        return 0.8 * Math.sin(2 * Math.PI * 60 * t) * Math.exp(-t * 12);
      }),
    ],
    FIXTURE_SAMPLE_RATE,
  );
}

export function buildHatWav(): Uint8Array<ArrayBuffer> {
  let seed = 1;
  return encodeWav(
    [
      tone(HAT_FRAMES, (i) => {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        return (seed / 1073741824 - 1) * 0.5 * Math.exp(-i / 600);
      }),
    ],
    FIXTURE_SAMPLE_RATE,
  );
}

const PAK_META = {
  info: "teenage engineering - pak file",
  pak_version: 1,
  pak_type: "project",
  pak_release: "1.2.0",
  device_name: "EP",
  device_sku: "TE032AS001",
  device_version: "2.5.1",
  generated_at: "2026-12-10T00:00:00.000Z",
  author: "synthetic test fixture",
};

/** Official-style `.ppak`: ZIP with leading-slash entry names. */
export function buildFixturePpak(): Uint8Array {
  const mtime = new Date("2026-12-10T00:00:00Z");
  return zipSync(
    {
      "/meta.json": [strToU8(JSON.stringify(PAK_META, null, 2)), { mtime }],
      "/projects/P01.tar": [buildFixtureProjectTar(), { mtime }],
      [`/sounds/${KICK_SLOT} fixture kick.wav`]: [buildKickWav(), { mtime }],
      [`/sounds/${String(HAT_SLOT).padStart(3, "0")} fixture hat.wav`]: [buildHatWav(), { mtime }],
    },
    { level: 0 },
  );
}

/** Studio-style backup ZIP (same layout `capture-backup.ts` writes). */
export function buildFixtureStudioBackup(): Uint8Array {
  const root = "EP-133-backup-fixture";
  const manifest = {
    format: 1,
    device: "EP-133",
    created: "2026-12-10T00:00:00.000Z",
    complete: true,
    sounds: [
      { slot: HAT_SLOT, file: "100.wav", name: "fixture hat" },
      { slot: KICK_SLOT, file: "421.wav", name: "fixture kick" },
    ],
    projects: [{ id: 3000, file: "project-3000.tar", name: "P01" }],
  };
  return zipSync(
    {
      [`${root}/manifest.json`]: strToU8(JSON.stringify(manifest)),
      [`${root}/projects/project-3000.tar`]: buildFixtureProjectTar(),
      [`${root}/sounds/100.wav`]: buildHatWav(),
      [`${root}/sounds/421.wav`]: buildKickWav(),
    },
    { level: 0 },
  );
}
