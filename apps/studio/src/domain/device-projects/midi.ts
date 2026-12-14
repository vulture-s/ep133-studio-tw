/**
 * Standard MIDI File (format 1) export for a decoded pattern/scene, plus a
 * small reader used by the round-trip tests. One track per group A–D.
 */

import { GROUPS, PPQN, padMidiNote } from "./project";
import type { Timeline } from "./timeline";

/**
 * `pad`: each hit uses the pad's MIDI note (A 36–47 … D 72–83), the same
 * notes a manual pad press emits — drum-rack friendly.
 * `pitch`: each hit uses the event's note byte, which is what the device
 * emits during sequencer playback (60 = unison with the pad root).
 */
export type MidiNoteMode = "pad" | "pitch";

function vlq(value: number): number[] {
  const bytes = [value & 0x7f];
  let v = value >>> 7;
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  return bytes;
}

function chunk(id: string, body: number[]): number[] {
  const len = body.length;
  return [
    ...Array.from(id, (c) => c.charCodeAt(0)),
    (len >>> 24) & 255,
    (len >>> 16) & 255,
    (len >>> 8) & 255,
    len & 255,
    ...body,
  ];
}

function textMeta(type: number, text: string): number[] {
  const bytes = Array.from(new TextEncoder().encode(text));
  return [0xff, type, ...vlq(bytes.length), ...bytes];
}

export function encodeMidi(
  timeline: Timeline,
  noteMode: MidiNoteMode = "pad",
  title = "EP-133",
): Uint8Array<ArrayBuffer> {
  const tracks: number[][] = [];
  const usPerQuarter = Math.round(60_000_000 / timeline.bpm);
  const [num, den] = timeline.timeSignature;
  tracks.push([
    0,
    ...textMeta(0x03, title),
    0,
    0xff,
    0x51,
    3,
    (usPerQuarter >> 16) & 255,
    (usPerQuarter >> 8) & 255,
    usPerQuarter & 255,
    0,
    0xff,
    0x58,
    4,
    num,
    Math.max(0, Math.round(Math.log2(den))),
    24,
    8,
    ...vlq(timeline.lengthTicks),
    0xff,
    0x2f,
    0,
  ]);

  for (const group of timeline.groups) {
    const channel = GROUPS.indexOf(group);
    const hits = timeline.hits.filter((h) => h.group === group);
    const noteOf = (h: (typeof hits)[number]) => (noteMode === "pad" ? padMidiNote(group, h.pad) : h.note);
    const messages: { tick: number; on: boolean; note: number; velocity: number }[] = [];
    hits.forEach((h, i) => {
      const note = noteOf(h);
      // Clip so a note ends before the next hit of the same note (pads are monophonic).
      const next = hits.slice(i + 1).find((n) => noteOf(n) === note);
      const end = Math.min(
        h.tick + h.duration,
        next ? next.tick : Number.POSITIVE_INFINITY,
        timeline.lengthTicks,
      );
      messages.push({ tick: h.tick, on: true, note, velocity: h.velocity });
      messages.push({ tick: Math.max(h.tick + 1, end), on: false, note, velocity: 0 });
    });
    messages.sort((a, b) => a.tick - b.tick || Number(a.on) - Number(b.on));
    const body: number[] = [0, ...textMeta(0x03, `Group ${group}`)];
    let last = 0;
    for (const m of messages) {
      body.push(...vlq(m.tick - last), (m.on ? 0x90 : 0x80) | channel, m.note & 0x7f, m.velocity & 0x7f);
      last = m.tick;
    }
    body.push(...vlq(Math.max(0, timeline.lengthTicks - last)), 0xff, 0x2f, 0);
    tracks.push(body);
  }

  const header = chunk("MThd", [0, 1, 0, tracks.length, (PPQN >> 8) & 255, PPQN & 255]);
  return new Uint8Array([...header, ...tracks.flatMap((t) => chunk("MTrk", t))]);
}

export interface ParsedMidiNote {
  tick: number;
  note: number;
  velocity: number;
  duration: number;
  channel: number;
}

export interface ParsedMidi {
  format: number;
  ppq: number;
  bpm: number | null;
  timeSignature: [number, number] | null;
  tracks: { name: string; notes: ParsedMidiNote[]; endTick: number }[];
}

/** Minimal SMF reader (enough to verify our own exports). */
export function parseMidi(bytes: Uint8Array): ParsedMidi {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const id = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));
  if (id(0) !== "MThd") throw new Error("Not a MIDI file.");
  const format = dv.getUint16(8);
  const trackCount = dv.getUint16(10);
  const ppq = dv.getUint16(12);
  let bpm: number | null = null;
  let timeSignature: [number, number] | null = null;
  const tracks: ParsedMidi["tracks"] = [];
  let at = 8 + dv.getUint32(4);
  for (let t = 0; t < trackCount; t++) {
    if (id(at) !== "MTrk") throw new Error("Missing MTrk chunk.");
    const end = at + 8 + dv.getUint32(at + 4);
    let p = at + 8;
    let tick = 0;
    let status = 0;
    let name = "";
    const open = new Map<string, { tick: number; velocity: number }>();
    const notes: ParsedMidiNote[] = [];
    const readVlq = () => {
      let v = 0;
      for (;;) {
        const b = bytes[p++] ?? 0;
        v = (v << 7) | (b & 0x7f);
        if (!(b & 0x80)) return v;
      }
    };
    while (p < end) {
      tick += readVlq();
      let b = bytes[p] ?? 0;
      if (b & 0x80) {
        status = b;
        p++;
      } else b = status;
      if (status === 0xff) {
        const type = bytes[p++] ?? 0;
        const len = readVlq();
        const data = bytes.subarray(p, p + len);
        if (type === 0x03) name = new TextDecoder().decode(data);
        if (type === 0x51)
          bpm =
            Math.round(
              (60_000_000 / (((data[0] ?? 0) << 16) | ((data[1] ?? 0) << 8) | (data[2] ?? 0))) * 1000,
            ) / 1000;
        if (type === 0x58) timeSignature = [data[0] ?? 4, 2 ** (data[1] ?? 2)];
        p += len;
        continue;
      }
      const kind = status & 0xf0;
      const channel = status & 0x0f;
      const d1 = bytes[p++] ?? 0;
      const d2 = kind === 0xc0 || kind === 0xd0 ? 0 : (bytes[p++] ?? 0);
      const key = `${channel}:${d1}`;
      if (kind === 0x90 && d2 > 0) open.set(key, { tick, velocity: d2 });
      else if (kind === 0x80 || (kind === 0x90 && d2 === 0)) {
        const started = open.get(key);
        if (started) {
          notes.push({
            tick: started.tick,
            note: d1,
            velocity: started.velocity,
            duration: tick - started.tick,
            channel,
          });
          open.delete(key);
        }
      }
    }
    notes.sort((a, b) => a.tick - b.tick || a.note - b.note);
    tracks.push({ name, notes, endTick: tick });
    at = end;
  }
  return { format, ppq, bpm, timeSignature, tracks };
}

export function midiFileName(projectLabel: string, selectionLabel: string, noteMode: MidiNoteMode): string {
  return `${projectLabel}_${selectionLabel}_${noteMode === "pad" ? "pad-notes" : "pitch-notes"}.mid`;
}
