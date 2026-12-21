/**
 * P6 — panel SAMPLE / CHOP / tempo match on local audio only (manual §10.1, §10.3, §8.4.2).
 *
 * - Records from the browser microphone (getUserMedia, the browser asks for permission) or
 *   resamples Studio's own browser-synth output. The take becomes a *local* pad sample in
 *   this browser (`BrowserSynth.setLocalPadBuffer`); it is never uploaded to a unit.
 * - The unit's other sources (line in mono / stereo / L / R, USB) cannot be told apart or
 *   reached from a browser page — they are listed and refused with a reason.
 * - Tempo match and attack chop use a simple onset estimate (近似).
 */

import { captureAudio } from "@/audio/audio-session";

export type SampleSourceId =
  | "mic"
  | "line"
  | "lineStereo"
  | "resample"
  | "resampleStereo"
  | "lineL"
  | "lineR"
  | "usb"
  | "usbStereo";

export interface SampleSource {
  id: SampleSourceId;
  /** The manual's name (§10.1). */
  name: string;
  /** Screen code: the manual's label in brackets (mic / in / rsp / L.IN / R.IN / usb). */
  code: string;
  possible: boolean;
  /** Possible, but the browser take is mono (近似). */
  monoOnly?: boolean;
}

/** −/+ order in sample mode = the manual's list order (§10.1). */
export const SAMPLE_SOURCES: readonly SampleSource[] = [
  { id: "mic", name: "mic", code: "MIC", possible: true },
  { id: "line", name: "line in mono", code: "in", possible: false },
  { id: "lineStereo", name: "line in stereo", code: "in", possible: false },
  { id: "resample", name: "resample mono", code: "RSP", possible: true },
  { id: "resampleStereo", name: "resample stereo", code: "RSP", possible: true, monoOnly: true },
  { id: "lineL", name: "line in left mono", code: "L.In", possible: false },
  { id: "lineR", name: "line in right mono", code: "r.In", possible: false },
  { id: "usb", name: "usb mono", code: "USb", possible: false },
  { id: "usbStereo", name: "usb stereo", code: "USb", possible: false },
];

export const isResampleSource = (id: SampleSourceId) => id === "resample" || id === "resampleStereo";

/** Longest take (whats-new: 20 s stereo; 40 s mono). Browser takes are mono, capped at 20 s (近似). */
export const SAMPLE_MAX_SECONDS = 20;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Y = threshold 0–100 → linear amplitude where the take starts (0 = start at once). */
export function thresholdLevel(threshold: number): number {
  const t = clamp(threshold, 0, 100) / 100;
  return t === 0 ? 0 : 0.002 + t * t * 0.5;
}

/** X = input level 0–100 → gain (50 = unity, 推定). */
export function inputGain(level: number): number {
  return 2 ** ((clamp(level, 0, 100) - 50) / 12.5);
}

/** Joins captured chunks and drops what comes before the first sample above `level`. */
export function trimToThreshold(
  chunks: readonly Float32Array[],
  level: number,
  maxSamples: number,
): Float32Array {
  let total = 0;
  for (const c of chunks) total += c.length;
  const all = new Float32Array(total);
  let o = 0;
  for (const c of chunks) {
    all.set(c, o);
    o += c.length;
  }
  let start = 0;
  if (level > 0) {
    start = all.findIndex((v) => Math.abs(v) >= level);
    if (start < 0) return new Float32Array(0);
  }
  return all.slice(start, Math.min(all.length, start + maxSamples));
}

// ─── Onsets (tempo match, attack chop) ────────────────────────────────────────────────

const FRAME_SEC = 0.01;

/** Positive energy flux per 10 ms frame. */
export function onsetEnvelope(data: Float32Array, sampleRate: number): Float32Array {
  const frame = Math.max(1, Math.round(sampleRate * FRAME_SEC));
  const frames = Math.floor(data.length / frame);
  const energy = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    let e = 0;
    for (let i = f * frame; i < (f + 1) * frame; i++) {
      const v = data[i] ?? 0;
      e += v * v;
    }
    energy[f] = Math.sqrt(e / frame);
  }
  const flux = new Float32Array(frames);
  for (let f = 1; f < frames; f++) flux[f] = Math.max(0, (energy[f] ?? 0) - (energy[f - 1] ?? 0));
  return flux;
}

/**
 * Tempo estimate (§8.4.2, 近似): autocorrelation of the onset envelope over 60–180 BPM.
 * Returns null when the audio has no clear pulse.
 */
export function estimateBpm(data: Float32Array, sampleRate: number): number | null {
  const flux = onsetEnvelope(data, sampleRate);
  if (flux.length < 200) return null;
  let mean = 0;
  for (const v of flux) mean += v;
  mean /= flux.length;
  if (mean <= 1e-6) return null;
  const centred = flux.map((v) => v - mean);
  const lagOf = (bpm: number) => 60 / bpm / FRAME_SEC;
  let best = 0;
  let bestBpm: number | null = null;
  let zero = 0;
  for (const v of centred) zero += v * v;
  for (let bpm = 60; bpm <= 180; bpm += 0.5) {
    const lag = lagOf(bpm);
    const lo = Math.floor(lag);
    const frac = lag - lo;
    let sum = 0;
    for (let i = 0; i + lo + 1 < centred.length; i++) {
      const a = centred[i] ?? 0;
      const b = (centred[i + lo] ?? 0) * (1 - frac) + (centred[i + lo + 1] ?? 0) * frac;
      sum += a * b;
    }
    // Prefer the faster of near-equal peaks only when clearly stronger.
    if (sum > best * 1.02) {
      best = sum;
      bestBpm = bpm;
    }
  }
  if (bestBpm === null || best < zero * 0.15) return null;
  return Math.round(bestBpm);
}

/**
 * Slice start points as fractions 0–1 of the source (§10.3). `equal` = even segments;
 * `attack` = the strongest transients (at least 50 ms apart), first slice at 0.
 */
export function chopPoints(
  data: Float32Array | null,
  sampleRate: number,
  slices: number,
  mode: "equal" | "attack",
): number[] {
  const n = Math.max(1, Math.round(slices));
  const equal = Array.from({ length: n }, (_, i) => i / n);
  if (mode === "equal" || !data || data.length === 0) return equal;
  const flux = onsetEnvelope(data, sampleRate);
  const order = Array.from(flux.keys()).sort((a, b) => (flux[b] ?? 0) - (flux[a] ?? 0));
  const picked: number[] = [0];
  const minGap = 5; // frames (50 ms)
  for (const f of order) {
    if (picked.length >= n) break;
    if ((flux[f] ?? 0) <= 0) break;
    if (picked.every((p) => Math.abs(p - f) >= minGap)) picked.push(f);
  }
  if (picked.length < n) return equal;
  const frames = Math.max(1, flux.length);
  return picked.sort((a, b) => a - b).map((f) => f / frames);
}

/** Copy `start`–`end` (fractions) of a buffer into a new one. */
export function sliceBuffer(
  ctx: BaseAudioContext,
  buffer: AudioBuffer,
  start: number,
  end: number,
): AudioBuffer {
  const from = Math.floor(clamp(start, 0, 1) * buffer.length);
  const to = Math.max(from + 1, Math.floor(clamp(end, 0, 1) * buffer.length));
  const out = ctx.createBuffer(buffer.numberOfChannels || 1, to - from, buffer.sampleRate);
  for (let ch = 0; ch < (buffer.numberOfChannels || 1); ch++) {
    out.getChannelData(ch).set(buffer.getChannelData(ch).subarray(from, to));
  }
  return out;
}

// ─── Recorder ─────────────────────────────────────────────────────────────────────────

export type SamplerError = "unsupported" | "denied" | "noSignal" | "impossibleSource";

export interface SamplerStart {
  source: SampleSourceId;
  inputLevel: number;
  threshold: number;
}

/** Records one take at a time from the mic or the synth output into memory (local only). */
export class PanelSampler {
  private chunks: Float32Array[] = [];
  private stream: MediaStream | null = null;
  private nodes: AudioNode[] = [];
  private opts: SamplerStart | null = null;
  recording = false;

  constructor(
    private context: () => AudioContext | null,
    private synthOutput: () => AudioNode | null,
  ) {}

  /** Throws a {@link SamplerError} string when the take cannot start. */
  async start(opts: SamplerStart): Promise<void> {
    await this.cancel();
    const source = SAMPLE_SOURCES.find((s) => s.id === opts.source);
    if (!source?.possible) throw "impossibleSource" satisfies SamplerError;
    const ctx = this.context();
    if (!ctx || typeof ctx.createScriptProcessor !== "function") throw "unsupported" satisfies SamplerError;
    let input: AudioNode | null;
    if (opts.source === "mic") {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia)
        throw "unsupported" satisfies SamplerError;
      try {
        this.stream = await captureAudio({ audio: true });
      } catch {
        throw "denied" satisfies SamplerError;
      }
      input = ctx.createMediaStreamSource(this.stream);
    } else {
      input = this.synthOutput();
      if (!input) throw "unsupported" satisfies SamplerError;
    }
    const gain = ctx.createGain();
    gain.gain.value = inputGain(opts.inputLevel);
    const proc = ctx.createScriptProcessor(4096, 1, 1);
    const sink = ctx.createGain();
    sink.gain.value = 0;
    this.chunks = [];
    proc.onaudioprocess = (e: AudioProcessingEvent) => {
      if (!this.recording) return;
      this.chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
    };
    input.connect(gain);
    gain.connect(proc);
    proc.connect(sink);
    sink.connect(ctx.destination);
    this.nodes = opts.source === "mic" ? [input, gain, proc, sink] : [gain, proc, sink];
    if (isResampleSource(opts.source))
      this.nodes.push({ disconnect: () => input.disconnect(gain) } as unknown as AudioNode);
    this.opts = opts;
    this.recording = true;
  }

  /** Ends the take; null = nothing above the threshold. */
  async stop(): Promise<AudioBuffer | null> {
    const ctx = this.context();
    const opts = this.opts;
    const chunks = this.chunks;
    await this.cancel();
    if (!ctx || !opts) return null;
    const rate = ctx.sampleRate || 44100;
    const data = trimToThreshold(chunks, thresholdLevel(opts.threshold), rate * SAMPLE_MAX_SECONDS);
    if (data.length === 0) return null;
    const buffer = ctx.createBuffer(1, data.length, rate);
    buffer.getChannelData(0).set(data);
    return buffer;
  }

  /** Raw samples recorded so far (tempo match reads them on release). */
  captured(): { data: Float32Array; sampleRate: number } {
    const rate = this.context()?.sampleRate ?? 44100;
    return { data: trimToThreshold(this.chunks, 0, rate * 60), sampleRate: rate };
  }

  async cancel(): Promise<void> {
    this.recording = false;
    for (const n of this.nodes) {
      try {
        n.disconnect();
      } catch {
        // Already disconnected.
      }
    }
    this.nodes = [];
    for (const t of this.stream?.getTracks?.() ?? []) t.stop();
    this.stream = null;
    this.opts = null;
  }
}
