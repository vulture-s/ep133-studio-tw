/**
 * Offline, SIMULATED per-pad render of a pattern/scene from backup WAVs.
 *
 * Pure TypeScript (no Web Audio) so it runs in tests and workers. It models
 * the decoded pad-record fields listed in `MODELLED` below using the
 * ep-series-sysex measurements; everything else the device does (effects,
 * fader automation, compressor, …) is NOT reproduced — see
 * docs/zh-TW/DEVICE-PROJECTS.md. Output is therefore labelled "simulated".
 */

import { zipSync } from "fflate";
import { type DecodedProject, findPad, type GroupId, type PadRecord, PPQN } from "./project";
import type { Hit, Timeline } from "./timeline";
import { type DecodedWav, decodeWav, encodeWav } from "./wav";

export const RENDER_SAMPLE_RATE = 48000;

export interface Stem {
  group: GroupId;
  pad: number;
  slot: number;
  hits: number;
  /** [left, right] */
  channels: [Float32Array, Float32Array];
  silentReason: string | null;
}

export interface RenderResult {
  sampleRate: number;
  frames: number;
  stems: Stem[];
  mix: [Float32Array, Float32Array];
  /** Common gain (dB) applied to stems and mix to avoid clipping; 0 if none. */
  gainDb: number;
  warnings: string[];
}

function dbToGain(db: number): number {
  return 10 ** (db / 20);
}

/** Byte 16: ~0.5 dB/unit below 100, soft ceiling of +6 dB at 200 (approximation of the measured curve). */
export function amplitudeGain(amplitude: number): number {
  return amplitude <= 100 ? dbToGain((amplitude - 100) * 0.5) : dbToGain((6 * (amplitude - 100)) / 100);
}

/** Event velocity: "shallower than linear" per measurements; modelled as sqrt. */
export function velocityGain(velocity: number): number {
  return Math.sqrt(Math.min(127, Math.max(1, velocity)) / 127);
}

/** Constant-power pan, byte 18 in −16…+16 (±16 mutes the far side). */
export function panGains(pan: number): [number, number] {
  const p = Math.min(16, Math.max(-16, pan));
  const theta = ((p + 16) / 32) * (Math.PI / 2);
  return [Math.cos(theta), Math.sin(theta)];
}

/** Release byte 20 → fade seconds; 255 = play-through (null). */
export function releaseSeconds(release: number): number | null {
  if (release >= 255) return null;
  return Math.max(0.02, (release / 70) ** 2);
}

function monoSource(wav: DecodedWav): Float32Array {
  if (wav.channels.length === 1) return wav.channels[0] ?? new Float32Array(0);
  const frames = wav.channels[0]?.length ?? 0;
  const out = new Float32Array(frames);
  for (const ch of wav.channels)
    for (let i = 0; i < frames; i++) out[i] = (out[i] ?? 0) + (ch[i] ?? 0) / wav.channels.length;
  return out;
}

function ticksToFrames(ticks: number, bpm: number, rate: number): number {
  return Math.round(((ticks * 60) / (bpm * PPQN)) * rate);
}

const DECLICK_SECONDS = 0.002;

function renderHit(
  out: [Float32Array, Float32Array],
  hit: Hit,
  pad: PadRecord,
  source: Float32Array,
  sourceRate: number,
  start: number,
  stop: number,
  bpm: number,
  rate: number,
): void {
  const trimStart = Math.min(pad.trimStart, source.length);
  const trimLength =
    pad.trimLength > 0 ? Math.min(pad.trimLength, source.length - trimStart) : source.length - trimStart;
  if (trimLength <= 0) return;
  const reverse = pad.timeMode === 3;
  const semitones = hit.note - pad.rootNote + pad.pitch + (pad.pitchFraction ?? 0) / 100;
  let step = (sourceRate / rate) * 2 ** (semitones / 12);
  if (pad.timeMode === 1 && pad.sampleBpm > 0) step *= bpm / pad.sampleBpm;
  const gain = amplitudeGain(pad.amplitude) * velocityGain(hit.velocity);
  const [gl, gr] = panGains(pad.pan);
  const fade = releaseSeconds(pad.release);
  // One-shot: decay starts at note-on. Key/legato: sustain until note-off, then fade.
  const fadeStart =
    fade === null
      ? Number.POSITIVE_INFINITY
      : pad.playMode === 0
        ? start
        : start + ticksToFrames(hit.duration, bpm, rate);
  const fadeFrames = fade === null ? 0 : Math.max(1, Math.round(fade * rate));
  const declick = Math.round(DECLICK_SECONDS * rate);
  const [left, right] = out;
  for (let f = start; f < stop; f++) {
    const pos = (f - start) * step;
    if (pos >= trimLength - 1) break;
    const i = Math.floor(pos);
    const frac = pos - i;
    const idx = reverse ? trimStart + trimLength - 1 - i : trimStart + i;
    const next = reverse ? idx - 1 : idx + 1;
    let v = (source[idx] ?? 0) * (1 - frac) + (source[next] ?? 0) * frac;
    let env = 1;
    if (f >= fadeStart) {
      env = 1 - (f - fadeStart) / fadeFrames;
      if (env <= 0) break;
    }
    if (stop - f < declick) env *= (stop - f) / declick;
    v *= gain * env;
    left[f] = (left[f] ?? 0) + v * gl;
    right[f] = (right[f] ?? 0) + v * gr;
  }
}

export function renderTimeline(
  project: DecodedProject,
  timeline: Timeline,
  samples: Map<number, DecodedWav>,
  rate = RENDER_SAMPLE_RATE,
): RenderResult {
  const warnings = [...timeline.warnings];
  const frames = ticksToFrames(timeline.lengthTicks, timeline.bpm, rate);
  const byPad = new Map<string, Hit[]>();
  for (const hit of timeline.hits) {
    const key = `${hit.group}${hit.pad}`;
    byPad.set(key, [...(byPad.get(key) ?? []), hit]);
  }
  const stems: Stem[] = [];
  for (const hits of byPad.values()) {
    const first = hits[0];
    if (!first) continue;
    const pad = findPad(project, first.group, first.pad);
    const channels: [Float32Array, Float32Array] = [new Float32Array(frames), new Float32Array(frames)];
    const stem: Stem = {
      group: first.group,
      pad: first.pad,
      slot: pad?.slot ?? 0,
      hits: hits.length,
      channels,
      silentReason: null,
    };
    stems.push(stem);
    const label = `${first.group}${String(first.pad).padStart(2, "0")}`;
    if (!pad) stem.silentReason = `pad ${label} has no pad record in the archive`;
    else if (pad.validity !== 0)
      stem.silentReason = `pad ${label} validity byte is ${pad.validity} (the device silences it)`;
    else if (pad.slot === 0) stem.silentReason = `pad ${label} has no sample assigned`;
    else if (!samples.has(pad.slot)) stem.silentReason = `sample slot ${pad.slot} is not in this backup`;
    if (stem.silentReason || !pad) {
      warnings.push(`Silent stem: ${stem.silentReason}.`);
      continue;
    }
    const wav = samples.get(pad.slot) as DecodedWav;
    const source = monoSource(wav);
    // Choke partners: same pad (pads are monophonic) and, for choke pads, any choke pad in the group.
    const chokers = timeline.hits.filter((h) => {
      if (h.group !== first.group) return false;
      if (h.pad === first.pad) return true;
      return pad.choke && !!findPad(project, h.group, h.pad)?.choke;
    });
    for (const hit of hits) {
      const start = ticksToFrames(hit.tick, timeline.bpm, rate);
      const next = chokers.find((h) => h.tick > hit.tick);
      const stop = Math.min(frames, next ? ticksToFrames(next.tick, timeline.bpm, rate) : frames);
      renderHit(channels, hit, pad, source, wav.sampleRate, start, stop, timeline.bpm, rate);
    }
  }
  stems.sort((a, b) => a.group.localeCompare(b.group) || a.pad - b.pad);

  const mix: [Float32Array, Float32Array] = [new Float32Array(frames), new Float32Array(frames)];
  for (const stem of stems) {
    for (let c = 0; c < 2; c++) {
      const src = stem.channels[c] as Float32Array;
      const dst = mix[c] as Float32Array;
      for (let i = 0; i < frames; i++) dst[i] = (dst[i] ?? 0) + (src[i] ?? 0);
    }
  }
  let peak = 0;
  for (const ch of mix) for (const v of ch) peak = Math.max(peak, Math.abs(v));
  let gainDb = 0;
  if (peak > 0.98) {
    const g = 0.98 / peak;
    gainDb = Math.round(20 * Math.log10(g) * 10) / 10;
    for (const ch of [...mix, ...stems.flatMap((s) => s.channels)])
      for (let i = 0; i < ch.length; i++) ch[i] = (ch[i] ?? 0) * g;
    warnings.push(`Mix peaked above 0 dBFS; stems and mix lowered by ${-gainDb} dB together.`);
  }
  return { sampleRate: rate, frames, stems, mix, gainDb, warnings };
}

export function stemFileName(
  projectLabel: string,
  selectionLabel: string,
  stem: Pick<Stem, "group" | "pad">,
): string {
  return `${projectLabel}_${selectionLabel}_pad-${stem.group}${String(stem.pad).padStart(2, "0")}_simulated.wav`;
}

export function mixFileName(projectLabel: string, selectionLabel: string): string {
  return `${projectLabel}_${selectionLabel}_mix_simulated.wav`;
}

/** Packs every stem plus the mix as 16-bit WAVs into one ZIP (all names carry "simulated"). */
export function renderZip(
  result: RenderResult,
  projectLabel: string,
  selectionLabel: string,
): Uint8Array<ArrayBuffer> {
  const files: Record<string, Uint8Array> = {};
  for (const stem of result.stems)
    files[stemFileName(projectLabel, selectionLabel, stem)] = encodeWav(stem.channels, result.sampleRate);
  files[mixFileName(projectLabel, selectionLabel)] = encodeWav(result.mix, result.sampleRate);
  return zipSync(files, { level: 0 }) as Uint8Array<ArrayBuffer>;
}

/** Decodes the backup's WAVs; undecodable files are reported, not thrown. */
export function decodeSamples(samples: Map<number, { data: Uint8Array }>): {
  decoded: Map<number, DecodedWav>;
  errors: string[];
} {
  const decoded = new Map<number, DecodedWav>();
  const errors: string[] = [];
  for (const [slot, { data }] of samples) {
    try {
      decoded.set(slot, decodeWav(data));
    } catch (error) {
      errors.push(`Slot ${slot}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return { decoded, errors };
}
