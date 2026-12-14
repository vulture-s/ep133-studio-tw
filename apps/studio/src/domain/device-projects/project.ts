/**
 * Read-only decoder for one EP-133 project archive (`/projects/PNN.tar`).
 *
 * Byte layouts follow kmorrill/ep-series-sysex `docs/project-format.md`
 * (MIT, firmware of record OS 2.5.1). Anything the decoder does not
 * understand is reported in `unparsed` / `issues` — never silently dropped.
 */

import { readTar } from "./tar";

export const GROUPS = ["A", "B", "C", "D"] as const;
export type GroupId = (typeof GROUPS)[number];

/** Sequencer resolution: 96 ticks per quarter note, 384 per 4/4 bar. */
export const PPQN = 96;
export const TICKS_PER_BAR = PPQN * 4;

export const FADER_PARAMETERS = [
  "LVL",
  "PTC",
  "TIM",
  "LPF",
  "HPF",
  "FX",
  "ATK",
  "REL",
  "PAN",
  "TUNE",
  "VEL",
  "MOD",
] as const;

/** Archive pNN → offset added to the group's MIDI base note (36 + group*12). */
const PAD_NOTE_OFFSET = [9, 10, 11, 6, 7, 8, 3, 4, 5, 0, 1, 2] as const;
/** Archive pNN → physical keypad label. */
const PAD_LABEL = ["7", "8", "9", "4", "5", "6", "1", "2", "3", ".", "0", "ENTER"] as const;

export function padMidiNote(group: GroupId, pad: number): number {
  return 36 + GROUPS.indexOf(group) * 12 + (PAD_NOTE_OFFSET[pad - 1] ?? 0);
}

export function padLabel(pad: number): string {
  return PAD_LABEL[pad - 1] ?? "?";
}

export interface PadRecord {
  group: GroupId;
  /** Archive pad number 1–12 (`pads/a/p01` = 1). */
  pad: number;
  recordSize: number;
  /** Byte 0 — must be 0; nonzero silences the pad. */
  validity: number;
  slot: number;
  midiChannel: number;
  trimStart: number;
  trimLength: number;
  sampleBpm: number;
  amplitude: number;
  pitch: number;
  pan: number;
  attack: number;
  release: number;
  timeMode: number;
  choke: boolean;
  playMode: number;
  rootNote: number;
  /** Byte 26 in the 27-byte Sample-Tool form, else null. */
  pitchFraction: number | null;
  /** Fields this decoder could not read (short record etc.). */
  unparsed: string[];
}

export interface NoteEvent {
  tick: number;
  /** Archive pad number 1–12. */
  pad: number;
  note: number;
  velocity: number;
  duration: number;
  flag: number;
}

export interface AutomationEvent {
  tick: number;
  parameter: number;
  value: number;
}

export interface UnparsedRecord {
  index: number;
  bytes: number[];
  reason: string;
}

export interface Pattern {
  group: GroupId;
  index: number;
  member: string;
  bars: number;
  events: NoteEvent[];
  automation: AutomationEvent[];
  unparsed: UnparsedRecord[];
  issues: string[];
}

export interface Scene {
  number: number;
  /** 1-based pattern index per group A–D (0 = none). */
  patterns: [number, number, number, number];
  timeSignature: [number, number];
}

export interface UnparsedMember {
  name: string;
  bytes: number;
  reason: string;
}

export interface DecodedProject {
  /** Project BPM from `settings`, or null when the member is absent/unreadable. */
  bpm: number | null;
  pads: PadRecord[];
  patterns: Pattern[];
  scenes: Scene[];
  song: number[];
  unparsed: UnparsedMember[];
  issues: string[];
}

function view(data: Uint8Array): DataView {
  return new DataView(data.buffer, data.byteOffset, data.byteLength);
}

function i8(byte: number): number {
  return byte > 127 ? byte - 256 : byte;
}

export function decodePad(group: GroupId, pad: number, data: Uint8Array): PadRecord {
  const unparsed: string[] = [];
  const dv = view(data);
  const at = (i: number) => data[i] ?? 0;
  if (data.length < 26) unparsed.push(`record is ${data.length} bytes (expected 26 or 27)`);
  if (data.length > 27) unparsed.push(`bytes 27–${data.length - 1} (unknown extension)`);
  return {
    group,
    pad,
    recordSize: data.length,
    validity: at(0),
    slot: data.length >= 3 ? dv.getUint16(1, true) : 0,
    midiChannel: at(3),
    trimStart: data.length >= 8 ? dv.getUint32(4, true) : 0,
    trimLength: data.length >= 12 ? dv.getUint32(8, true) : 0,
    sampleBpm: data.length >= 16 ? dv.getFloat32(12, true) : 120,
    amplitude: data.length > 16 ? at(16) : 100,
    pitch: i8(at(17)),
    pan: i8(at(18)),
    attack: at(19),
    release: data.length > 20 ? at(20) : 255,
    timeMode: at(21),
    choke: at(22) !== 0,
    playMode: at(23),
    rootNote: data.length > 24 ? at(24) : 60,
    pitchFraction: data.length >= 27 ? i8(at(26)) : null,
    unparsed,
  };
}

export function decodePattern(group: GroupId, index: number, member: string, data: Uint8Array): Pattern {
  const issues: string[] = [];
  const events: NoteEvent[] = [];
  const automation: AutomationEvent[] = [];
  const unparsed: UnparsedRecord[] = [];
  if (data.length < 4) {
    return {
      group,
      index,
      member,
      bars: 1,
      events,
      automation,
      unparsed,
      issues: ["header shorter than 4 bytes"],
    };
  }
  const dv = view(data);
  const [h0, bars = 1, count = 0, h3] = data;
  if (h0 !== 0) issues.push(`header byte 0 is ${h0} (must be 0 on EP-133)`);
  if (h3 !== 0) issues.push(`header byte 3 = ${h3} (meaning unknown)`);
  const available = Math.floor((data.length - 4) / 8);
  if (available !== count) issues.push(`header says ${count} records, member holds ${available}`);
  if ((data.length - 4) % 8 !== 0) issues.push(`${(data.length - 4) % 8} trailing bytes not decoded`);
  const total = Math.min(count, available);
  for (let r = 0; r < total; r++) {
    const o = 4 + r * 8;
    const rec = Array.from(data.subarray(o, o + 8));
    const tick = dv.getUint16(o, true);
    const kind = rec[2] ?? 0;
    if (kind % 8 === 0) {
      const pad = kind / 8 + 1;
      const velocity = rec[4] ?? 0;
      if (pad > 12) {
        unparsed.push({ index: r, bytes: rec, reason: `pad byte 0x${kind.toString(16)} out of range` });
        continue;
      }
      if (velocity === 0 || velocity > 127)
        issues.push(`record ${r}: velocity byte ${velocity} (device emits 1)`);
      events.push({
        tick,
        pad,
        note: rec[3] ?? 60,
        velocity,
        duration: dv.getUint16(o + 5, true),
        flag: rec[7] ?? 0,
      });
    } else if ((kind === 0x01 || kind === 0x05) && (rec[3] ?? 99) <= 11) {
      automation.push({ tick, parameter: rec[3] ?? 0, value: dv.getUint16(o + 5, true) });
    } else {
      unparsed.push({ index: r, bytes: rec, reason: `record type 0x${kind.toString(16)} not decoded` });
    }
  }
  return { group, index, member, bars, events, automation, unparsed, issues };
}

const SCENE_HEADER = 7;
const SCENE_CHUNK = 6;
const TRAILER = SCENE_HEADER + 99 * SCENE_CHUNK;

export function decodeScenes(data: Uint8Array): { scenes: Scene[]; song: number[]; issues: string[] } {
  const issues: string[] = [];
  if (data.length < TRAILER + 12) {
    return { scenes: [], song: [], issues: [`scenes member is ${data.length} bytes (expected 712)`] };
  }
  const scenes: Scene[] = [];
  for (let i = 0; i < 99; i++) {
    const o = SCENE_HEADER + i * SCENE_CHUNK;
    const patterns = [data[o] ?? 0, data[o + 1] ?? 0, data[o + 2] ?? 0, data[o + 3] ?? 0] as [
      number,
      number,
      number,
      number,
    ];
    if (patterns.every((p) => p === 0)) continue;
    scenes.push({ number: i + 1, patterns, timeSignature: [data[o + 4] ?? 4, data[o + 5] ?? 4] });
  }
  const songLength = data[TRAILER + 11] ?? 0;
  const song = Array.from(data.subarray(TRAILER + 12, TRAILER + 12 + songLength));
  return { scenes, song, issues };
}

const PAD_MEMBER = /^pads\/([abcd])\/p(\d\d)$/;
const PATTERN_MEMBER = /^patterns\/([abcd])(\d\d)$/;

export function decodeProject(tar: Uint8Array): DecodedProject {
  const { members, issues } = readTar(tar);
  const project: DecodedProject = {
    bpm: null,
    pads: [],
    patterns: [],
    scenes: [],
    song: [],
    unparsed: [],
    issues: [...issues],
  };
  if (members.length === 0) project.issues.push("No TAR members found.");
  for (const member of members) {
    if (member.type === "directory") continue;
    const name = member.name;
    const pad = PAD_MEMBER.exec(name);
    const pattern = PATTERN_MEMBER.exec(name);
    if (pad) {
      const group = pad[1]?.toUpperCase() as GroupId;
      project.pads.push(decodePad(group, Number(pad[2]), member.data));
    } else if (pattern) {
      const group = pattern[1]?.toUpperCase() as GroupId;
      project.patterns.push(decodePattern(group, Number(pattern[2]), name, member.data));
    } else if (name === "scenes") {
      const scenes = decodeScenes(member.data);
      project.scenes = scenes.scenes;
      project.song = scenes.song;
      project.issues.push(...scenes.issues);
      project.unparsed.push({
        name,
        bytes: member.data.length,
        reason: "scene header and trailer bytes other than song list",
      });
    } else if (name === "settings") {
      if (member.data.length >= 8) {
        const bpm = view(member.data).getFloat32(4, true);
        if (Number.isFinite(bpm) && bpm > 0 && bpm < 1000) project.bpm = Math.round(bpm * 100) / 100;
        else project.issues.push(`settings BPM field unreadable (${bpm})`);
      }
      project.unparsed.push({
        name,
        bytes: member.data.length,
        reason: "fader bases/assignment and unknown bytes (only BPM is decoded)",
      });
    } else {
      project.unparsed.push({
        name,
        bytes: member.data.length,
        reason:
          name === "fx_settings" ? "master FX / output compressor / sidechain not decoded" : "unknown member",
      });
    }
  }
  if (project.bpm === null) project.issues.push("No readable settings member: BPM unknown.");
  project.pads.sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || a.pad - b.pad);
  project.patterns.sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || a.index - b.index);
  return project;
}

export function findPad(project: DecodedProject, group: GroupId, pad: number): PadRecord | undefined {
  return project.pads.find((p) => p.group === group && p.pad === pad);
}

export function findPattern(project: DecodedProject, group: GroupId, index: number): Pattern | undefined {
  return project.patterns.find((p) => p.group === group && p.index === index);
}

/** Pattern length in ticks (bars of 4/4 at 96 PPQN). */
export function patternTicks(pattern: Pattern): number {
  return Math.max(1, pattern.bars) * TICKS_PER_BAR;
}
