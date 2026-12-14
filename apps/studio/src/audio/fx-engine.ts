/**
 * P6 — local Web Audio FX for the browser synth (manual §11–§11.9.1). 近似 throughout: the
 * six send effects, the punch-in FX, the master compressor and the note-triggered sidechain
 * are built from stock Web Audio nodes; they will not sound like the unit.
 *
 * Local audio only: nothing here reaches a device.
 *
 * - One master send effect at a time (§11: "each group can send to one master FX"); the
 *   effect is chosen with −/+ in FX mode and has two parameters (X / Y, 0–100).
 * - Punch-in FX (§11.7) sit on the master bus, stack in series in pad order. Which effect
 *   sits on which pad is not in the manual (audit §三 #3): FX+1 = beat repeat (whats-new) and
 *   a tape stop exists (whats-new); every other assignment is 推定.
 * - The mapping functions are pure (exported for tests); {@link FxEngine} owns the nodes.
 */

export const FX_EFFECTS = ["delay", "reverb", "distortion", "chorus", "filter", "compressor"] as const;
export type FxEffect = (typeof FX_EFFECTS)[number];
/** Screen codes for the six effects (推定 — the manual does not list them). */
export const FX_CODES: Record<FxEffect, string> = {
  delay: "dLY",
  reverb: "rEV",
  distortion: "dST",
  chorus: "CHO",
  filter: "FLT",
  compressor: "CMP",
};
/** Default X / Y per effect (0–100, 推定). */
export const FX_DEFAULT_PARAMS: Record<FxEffect, readonly [number, number]> = {
  delay: [40, 40],
  reverb: [50, 50],
  distortion: [40, 50],
  chorus: [40, 40],
  filter: [50, 20],
  compressor: [40, 50],
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const unit = (v: number) => clamp(v, 0, 100) / 100;

export interface DelaySettings {
  time: number;
  feedback: number;
}
export interface ReverbSettings {
  seconds: number;
  /** "lowpass" = darker, "highpass" = brighter. */
  tone: BiquadFilterType;
  toneHz: number;
}
export interface DistortionSettings {
  drive: number;
  colorHz: number;
  colorQ: number;
}
export interface ChorusSettings {
  rateHz: number;
  feedback: number;
  depth: number;
}
export interface FilterSettings {
  type: BiquadFilterType;
  hz: number;
  q: number;
}
export interface CompressorSettings {
  preGain: number;
  attack: number;
  release: number;
}

/** §11.1 delay: X = length (time between repeats), Y = feedback (how many repeats). */
export function delaySettings(x: number, y: number): DelaySettings {
  return { time: 0.02 + unit(x) ** 1.5 * 0.98, feedback: unit(y) * 0.9 };
}
/** §11.2 reverb: X = length (room size), Y = colour (darker ← 50 → brighter). */
export function reverbSettings(x: number, y: number): ReverbSettings {
  const c = clamp(y, 0, 100);
  return {
    seconds: 0.3 + unit(x) * 5.7,
    tone: c < 50 ? "lowpass" : "highpass",
    toneHz: c < 50 ? 800 * 20 ** (c / 50) : 20 * 40 ** ((c - 50) / 50),
  };
}
/** §11.3 distortion: X = drive, Y = colour (filter + resonance, lows ← → highs). */
export function distortionSettings(x: number, y: number): DistortionSettings {
  return { drive: 1 + unit(x) * 99, colorHz: 200 * 40 ** unit(y), colorQ: 0.7 + unit(y) * 4 };
}
/** §11.4 chorus: X = modulation rate, Y = feedback (how prominent). */
export function chorusSettings(x: number, y: number): ChorusSettings {
  return { rateHz: 0.1 + unit(x) * 7.9, feedback: unit(y) * 0.85, depth: 0.002 + unit(y) * 0.004 };
}
/** §11.5 filter: X = cutoff (left of centre cuts highs, right cuts lows), Y = resonance. */
export function filterSettings(x: number, y: number): FilterSettings {
  const c = clamp(x, 0, 100);
  const q = 0.7 + unit(y) * 19.3;
  if (c < 50) return { type: "lowpass", hz: 20000 * (100 / 20000) ** ((50 - c) / 50), q };
  if (c > 50) return { type: "highpass", hz: 20 * 250 ** ((c - 50) / 50), q };
  return { type: "allpass", hz: 1000, q };
}
/** §11.6 / §11.9 compressor: X = drive (input level), Y = speed (how fast it squashes). */
export function compressorSettings(x: number, y: number): CompressorSettings {
  const speed = unit(y);
  return { preGain: 1 + unit(x) * 7, attack: 0.1 * (1 - speed) + 0.001, release: 1 * (1 - speed) + 0.03 };
}

/** Distortion curve (tanh, `drive` 1–100). */
export function driveCurve(drive: number, size = 1024): Float32Array {
  const curve = new Float32Array(size);
  const k = Math.max(1, drive);
  const norm = Math.tanh(k);
  for (let i = 0; i < size; i++) {
    const x = (i * 2) / (size - 1) - 1;
    curve[i] = Math.tanh(k * x) / norm;
  }
  return curve;
}

// ─── Punch-in FX (§11.7) ──────────────────────────────────────────────────────────────

export type PunchKind =
  | "repeat"
  | "lowpass"
  | "highpass"
  | "bandpass"
  | "tapestop"
  | "crush"
  | "gate"
  | "echo"
  | "kill"
  | "drive";

export interface PunchSpec {
  pad: string;
  kind: PunchKind;
  code: string;
  /** Beat repeat / gate: fraction of a beat. */
  beats?: number;
  /** true = named by whats-new (FX+1 beat repeat). Everything else is 推定. */
  documented: boolean;
}

/** Pad → punch-in effect. Only FX+1 is documented (whats-new); the rest is 推定. */
export const PUNCH_FX: readonly PunchSpec[] = [
  { pad: "1", kind: "repeat", code: "rP4", beats: 1 / 2, documented: true },
  { pad: "2", kind: "repeat", code: "rP8", beats: 1 / 4, documented: false },
  { pad: "3", kind: "repeat", code: "r16", beats: 1 / 8, documented: false },
  { pad: "4", kind: "lowpass", code: "LPF", documented: false },
  { pad: "5", kind: "highpass", code: "HPF", documented: false },
  { pad: "6", kind: "bandpass", code: "bPF", documented: false },
  { pad: "7", kind: "tapestop", code: "tSP", documented: false },
  { pad: "8", kind: "crush", code: "CrS", documented: false },
  { pad: "9", kind: "gate", code: "GAt", beats: 1 / 4, documented: false },
  { pad: "0", kind: "echo", code: "ECH", beats: 3 / 4, documented: false },
  { pad: ".", kind: "kill", code: "KiL", documented: false },
  { pad: "Enter", kind: "drive", code: "drV", documented: false },
];

export function punchSpec(pad: string): PunchSpec | undefined {
  return PUNCH_FX.find((p) => p.pad === pad);
}

export interface ActivePunch {
  pad: string;
  /** 0–1 from velocity / pen pressure (a mouse gives a fixed amount, 近似). */
  amount: number;
}

// ─── Sidechain (§11.9.1) ──────────────────────────────────────────────────────────────

export interface SidechainSettings {
  /** Source = a sound (pad label, e.g. "A."): its note triggers duck the destination. */
  source: string | null;
  dest: string | null;
  /** X: duck length 0–100 → 50–800 ms (推定). */
  length: number;
  /** Y: shape 0–100: 0 = linear recovery, 100 = held then fast (推定). */
  shape: number;
}

export function duckSeconds(length: number): number {
  return 0.05 + unit(length) * 0.75;
}

// ─── Engine ───────────────────────────────────────────────────────────────────────────

type Ctx = AudioContext;

const has = (ctx: Ctx, fn: string) => typeof (ctx as unknown as Record<string, unknown>)[fn] === "function";
const disconnect = (n: AudioNode | null | undefined) => {
  try {
    (n as { disconnect?: () => void } | null | undefined)?.disconnect?.();
  } catch {
    // Already disconnected.
  }
};

/** Builds a noise impulse response with an exponential tail (reverb, 近似). */
export function impulse(ctx: Ctx, seconds: number): AudioBuffer {
  const rate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.round(rate * seconds));
  const buffer = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  }
  return buffer;
}

interface SendChain {
  effect: FxEffect;
  nodes: AudioNode[];
  update: (x: number, y: number) => void;
}

/**
 * Master FX bus + punch-in insert. `busIn` collects every group's send; `punchIn` → `punchOut`
 * is spliced into the master path by the synth.
 */
export class FxEngine {
  readonly busIn: GainNode;
  readonly busOut: GainNode;
  readonly punchIn: GainNode;
  readonly punchOut: GainNode;
  private chain: SendChain | null = null;
  private punchNodes: AudioNode[] = [];
  private punchTimers: AudioScheduledSourceNode[] = [];
  /** What is live now (tests / UI). */
  effect: FxEffect = "delay";
  params: [number, number] = [...FX_DEFAULT_PARAMS.delay] as [number, number];
  punches: ActivePunch[] = [];

  constructor(
    private ctx: Ctx,
    private bpm: () => number,
  ) {
    this.busIn = ctx.createGain();
    this.busOut = ctx.createGain();
    this.punchIn = ctx.createGain();
    this.punchOut = ctx.createGain();
    this.punchIn.connect(this.punchOut);
    this.select("delay", FX_DEFAULT_PARAMS.delay[0], FX_DEFAULT_PARAMS.delay[1]);
  }

  /** −/+ in FX mode: swap the one master send effect. */
  select(effect: FxEffect, x: number, y: number): void {
    if (this.chain?.effect === effect) {
      this.setParams(x, y);
      return;
    }
    disconnect(this.busIn);
    for (const n of this.chain?.nodes ?? []) disconnect(n);
    this.effect = effect;
    this.params = [x, y];
    this.chain = this.build(effect);
    this.chain?.update(x, y);
  }

  setParams(x: number, y: number): void {
    this.params = [x, y];
    this.chain?.update(x, y);
  }

  private build(effect: FxEffect): SendChain | null {
    const c = this.ctx;
    const out = this.busOut;
    if (effect === "delay" && has(c, "createDelay")) {
      const delay = c.createDelay(2);
      const fb = c.createGain();
      this.busIn.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(out);
      return {
        effect,
        nodes: [delay, fb],
        update: (x, y) => {
          const s = delaySettings(x, y);
          delay.delayTime.value = s.time;
          fb.gain.value = s.feedback;
        },
      };
    }
    if (effect === "reverb" && has(c, "createConvolver")) {
      const conv = c.createConvolver();
      const tone = c.createBiquadFilter();
      this.busIn.connect(conv);
      conv.connect(tone);
      tone.connect(out);
      let seconds = -1;
      return {
        effect,
        nodes: [conv, tone],
        update: (x, y) => {
          const s = reverbSettings(x, y);
          if (Math.abs(s.seconds - seconds) > 0.05) {
            seconds = s.seconds;
            conv.buffer = impulse(c, s.seconds);
          }
          tone.type = s.tone;
          tone.frequency.value = s.toneHz;
        },
      };
    }
    if (effect === "distortion" && has(c, "createWaveShaper")) {
      const shaper = c.createWaveShaper();
      const color = c.createBiquadFilter();
      color.type = "peaking";
      this.busIn.connect(shaper);
      shaper.connect(color);
      color.connect(out);
      return {
        effect,
        nodes: [shaper, color],
        update: (x, y) => {
          const s = distortionSettings(x, y);
          shaper.curve = driveCurve(s.drive) as Float32Array<ArrayBuffer>;
          color.frequency.value = s.colorHz;
          color.Q.value = s.colorQ;
          if (color.gain) color.gain.value = 9;
        },
      };
    }
    if (effect === "chorus" && has(c, "createDelay") && has(c, "createOscillator")) {
      const delay = c.createDelay(0.1);
      delay.delayTime.value = 0.015;
      const fb = c.createGain();
      const lfo = c.createOscillator();
      const depth = c.createGain();
      lfo.connect(depth);
      depth.connect(delay.delayTime);
      lfo.start();
      this.busIn.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(out);
      return {
        effect,
        nodes: [delay, fb, lfo, depth],
        update: (x, y) => {
          const s = chorusSettings(x, y);
          lfo.frequency.value = s.rateHz;
          fb.gain.value = s.feedback;
          depth.gain.value = s.depth;
        },
      };
    }
    if (effect === "filter") {
      const f = c.createBiquadFilter();
      this.busIn.connect(f);
      f.connect(out);
      return {
        effect,
        nodes: [f],
        update: (x, y) => {
          const s = filterSettings(x, y);
          f.type = s.type;
          f.frequency.value = s.hz;
          f.Q.value = s.q;
        },
      };
    }
    if (effect === "compressor" && has(c, "createDynamicsCompressor")) {
      const pre = c.createGain();
      const comp = c.createDynamicsCompressor();
      this.busIn.connect(pre);
      pre.connect(comp);
      comp.connect(out);
      return {
        effect,
        nodes: [pre, comp],
        update: (x, y) => {
          const s = compressorSettings(x, y);
          pre.gain.value = s.preGain;
          if (comp.attack) comp.attack.value = s.attack;
          if (comp.release) comp.release.value = s.release;
          if (comp.threshold) comp.threshold.value = -30;
          if (comp.ratio) comp.ratio.value = 8;
        },
      };
    }
    return null;
  }

  // ── punch-in ──

  /** Rebuild the punch-in insert for the pads held now (series, pad order). */
  setPunches(punches: readonly ActivePunch[]): void {
    this.punches = [...punches];
    disconnect(this.punchIn);
    for (const n of this.punchNodes) disconnect(n);
    for (const t of this.punchTimers) {
      try {
        t.stop();
      } catch {
        // Not started.
      }
    }
    this.punchNodes = [];
    this.punchTimers = [];
    let head: AudioNode = this.punchIn;
    const ordered = PUNCH_FX.filter((p) => punches.some((a) => a.pad === p.pad));
    for (const spec of ordered) {
      const amount = punches.find((a) => a.pad === spec.pad)?.amount ?? 1;
      const node = this.punchNode(spec, amount, head);
      if (node) head = node;
    }
    head.connect(this.punchOut);
  }

  private punchNode(spec: PunchSpec, amount: number, input: AudioNode): AudioNode | null {
    const c = this.ctx;
    const beat = 60 / Math.max(1, this.bpm());
    const now = c.currentTime;
    const keep = (...n: AudioNode[]) => this.punchNodes.push(...n);
    switch (spec.kind) {
      case "repeat": {
        if (!has(c, "createDelay")) return null;
        // Beat repeat (近似): capture one slice into a delay loop with full feedback, mute the dry.
        const slice = beat * (spec.beats ?? 0.5);
        const capture = c.createGain();
        const delay = c.createDelay(4);
        const fb = c.createGain();
        const out = c.createGain();
        delay.delayTime.value = slice;
        fb.gain.value = 0.999;
        capture.gain.setValueAtTime(1, now);
        capture.gain.setValueAtTime(0, now + slice);
        input.connect(capture);
        capture.connect(delay);
        delay.connect(fb);
        fb.connect(delay);
        // First slice passes dry while the loop fills, then the loop takes over.
        const dry = c.createGain();
        dry.gain.setValueAtTime(1, now);
        dry.gain.setValueAtTime(0, now + slice);
        input.connect(dry);
        dry.connect(out);
        delay.connect(out);
        keep(capture, delay, fb, out, dry);
        return out;
      }
      case "lowpass":
      case "highpass":
      case "bandpass": {
        const f = c.createBiquadFilter();
        f.type = spec.kind;
        f.frequency.value =
          spec.kind === "lowpass"
            ? 300 + (1 - amount) * 1500
            : spec.kind === "highpass"
              ? 800 + amount * 2000
              : 1200;
        f.Q.value = spec.kind === "bandpass" ? 2 + amount * 4 : 4;
        input.connect(f);
        keep(f);
        return f;
      }
      case "tapestop": {
        if (!has(c, "createDelay")) return null;
        // Tape stop (近似): a growing delay time drops the pitch while the level fades out.
        const delay = c.createDelay(4);
        const g = c.createGain();
        const len = 0.4 + (1 - amount) * 0.8;
        delay.delayTime.setValueAtTime(0, now);
        delay.delayTime.linearRampToValueAtTime?.(len * 0.9, now + len);
        g.gain.setValueAtTime(1, now);
        g.gain.linearRampToValueAtTime?.(0, now + len);
        input.connect(delay);
        delay.connect(g);
        keep(delay, g);
        return g;
      }
      case "crush":
      case "drive": {
        if (!has(c, "createWaveShaper")) return null;
        const shaper = c.createWaveShaper();
        shaper.curve = (
          spec.kind === "crush" ? stepCurve(4 + Math.round((1 - amount) * 12)) : driveCurve(8 + amount * 40)
        ) as Float32Array<ArrayBuffer>;
        input.connect(shaper);
        keep(shaper);
        return shaper;
      }
      case "gate": {
        if (!has(c, "createOscillator")) return null;
        const g = c.createGain();
        g.gain.value = 0.5;
        const lfo = c.createOscillator();
        lfo.type = "square";
        lfo.frequency.value = 1 / (beat * (spec.beats ?? 0.25));
        const depth = c.createGain();
        depth.gain.value = 0.5;
        lfo.connect(depth);
        depth.connect(g.gain);
        lfo.start();
        this.punchTimers.push(lfo);
        input.connect(g);
        keep(g, lfo, depth);
        return g;
      }
      case "echo": {
        if (!has(c, "createDelay")) return null;
        const delay = c.createDelay(4);
        delay.delayTime.value = beat * (spec.beats ?? 0.75);
        const fb = c.createGain();
        fb.gain.value = 0.4 + amount * 0.3;
        const out = c.createGain();
        input.connect(out);
        input.connect(delay);
        delay.connect(fb);
        fb.connect(delay);
        delay.connect(out);
        keep(delay, fb, out);
        return out;
      }
      case "kill": {
        const g = c.createGain();
        g.gain.value = 1 - amount;
        input.connect(g);
        keep(g);
        return g;
      }
    }
  }
}

/** Staircase curve (bit-crush look-alike, `steps` levels). */
export function stepCurve(steps: number, size = 1024): Float32Array {
  const curve = new Float32Array(size);
  const n = Math.max(2, steps);
  for (let i = 0; i < size; i++) {
    const x = (i * 2) / (size - 1) - 1;
    curve[i] = Math.round(x * n) / n;
  }
  return curve;
}
