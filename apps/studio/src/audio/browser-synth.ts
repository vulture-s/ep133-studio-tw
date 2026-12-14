import type { CatalogSample, SampleCatalog, SampleKitPreset } from "@/audio/sample-catalog";
import type { InstrumentRole } from "@/domain/roles";
import { STORAGE_PREFIX } from "@/domain/storage";
import {
  type ActivePunch,
  compressorSettings,
  duckSeconds,
  FX_DEFAULT_PARAMS,
  type FxEffect,
  FxEngine,
  type SidechainSettings,
} from "./fx-engine";

/**
 * Per-group mix the panel's FADER drives (P4, manual §9.4). Same shape as
 * `components/beat/panel/fader-params.ts#GroupMix` (kept structural to avoid an audio → UI import).
 */
export interface SynthGroupMix {
  gain: number;
  pan: number;
  lpfHz: number;
  hpfHz: number;
  semitones: number;
  velocityScale: number;
  attack: number;
  releaseScale: number;
}

/**
 * Per-pad voice the panel's SOUND mode / sound edit sets (P5, manual §8.1–§8.2). Same shape as
 * `components/beat/panel/sound-edit.ts#PadVoice` (structural, to avoid an audio → UI import).
 * Local playback only.
 */
export interface SynthPadVoice {
  gain: number;
  semitones: number;
  pan: number;
  trimStart: number;
  trimLength: number;
  attackSec: number;
  releaseFraction: number;
  reverse: boolean;
  stretchBpm: number | null;
  stretchBars: number | null;
  mono: boolean;
  legato: boolean;
  chokeKey: string | null;
}

interface ActiveVoice {
  source: AudioBufferSourceNode;
  gain: GainNode;
  startedAt: number;
  offset: number;
  rate: number;
  duration: number;
}

interface GroupStrip {
  input: GainNode;
  hpf: BiquadFilterNode;
  lpf: BiquadFilterNode;
  pan: StereoPannerNode | null;
  /** P6: sidechain duck, solo mute, FX send (post-solo). */
  duck: GainNode;
  mute: GainNode;
  send: GainNode;
}

const GROUP_IDS = new Set(["A", "B", "C", "D"]);
/** Master output level at volume 100 (the old fixed level 0.7 ≈ volume 82). */
const MASTER_MAX = 0.85;

const midiToHz = (note: number): number => 440 * 2 ** ((note - 69) / 12);

const KIT_STORAGE_KEY = `${STORAGE_PREFIX}sampleKit`;
const PAD_OVERRIDES_STORAGE_KEY = `${STORAGE_PREFIX}padSamples`;
const DEFAULT_KIT_ID = "ep133-default";

interface FallbackSpec {
  gain: number;
  rootNote?: number;
  decay?: number;
  chokeGroup?: "hat" | "openhat";
}

const DEFAULT_ROLE_SPECS: Record<string, FallbackSpec> = {
  kick: { gain: 0.95 },
  snare: { gain: 0.95 },
  rim: { gain: 0.85 },
  clap: { gain: 0.9 },
  hat: { gain: 0.7, chokeGroup: "hat" },
  openhat: { gain: 0.7, chokeGroup: "openhat" },
  ride: { gain: 0.65 },
  crash: { gain: 0.7 },
  tom: { gain: 0.9 },
  perc: { gain: 0.75 },
  bass: { gain: 0.9, rootNote: 33, decay: 0.85 },
  keys: { gain: 0.75, rootNote: 48, decay: 1.1 },
};

function readStoredKitId(): string {
  if (typeof window === "undefined") return DEFAULT_KIT_ID;
  try {
    return window.localStorage.getItem(KIT_STORAGE_KEY) || DEFAULT_KIT_ID;
  } catch {
    return DEFAULT_KIT_ID;
  }
}

function readStoredPadOverrides(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(PAD_OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const clean: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === "string" && v.length > 0) clean[k] = v;
      }
      return clean;
    }
  } catch {
    // Ignore invalid stored overrides.
  }
  return {};
}

function persistStorage(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage restrictions.
  }
}

export class BrowserSynth {
  context: AudioContext | null = null;
  enabled = false;
  private master: DynamicsCompressorNode | null = null;
  private output: GainNode | null = null;
  private noise: AudioBuffer | null = null;

  private catalog: SampleCatalog | null = null;
  private sampleById = new Map<string, CatalogSample>();
  private catalogPromise: Promise<SampleCatalog | null> | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private inFlight = new Map<string, Promise<AudioBuffer | null>>();
  private activeKitId: string = readStoredKitId();
  private padOverrides: Record<string, string> = readStoredPadOverrides();
  private activeOpenHat: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  /** Pitch ratio applied to the voice being triggered (KEYS mode, `trigger(..., semitones)`). */
  private transpose = 1;
  /** Master level 0–1 from the panel VOLUME knob (P4; 推定: the manual does not describe it). */
  private masterLevel = 0.7;
  /** Per-group FADER mix (P4) and the Web Audio strip it drives (created on first use). */
  private groupMixes = new Map<string, SynthGroupMix>();
  private strips = new Map<string, GroupStrip>();
  /** Destination / envelope shaping for the voice being triggered (set in `trigger`). */
  private voiceOut: AudioNode | null = null;
  private voiceAttack = 0;
  private voiceRelease = 1;
  /** P5: per-pad voices (SOUND / sound edit) and the voices still sounding per pad / mute group. */
  private padVoices = new Map<string, SynthPadVoice>();
  private voicePad: string | null = null;
  private projectBpm = 120;
  private activeByPad = new Map<string, ActiveVoice>();
  private activeByChoke = new Map<string, ActiveVoice>();
  private reversedBuffers = new WeakMap<AudioBuffer, AudioBuffer>();
  // ── P6 (FX / output / sidechain / sampling). Local audio only; nothing reaches a unit. ──
  private fx: FxEngine | null = null;
  private drive: GainNode | null = null;
  private fxSends = new Map<string, number>();
  private fxSelection: { effect: FxEffect; x: number; y: number } = {
    effect: "delay",
    x: FX_DEFAULT_PARAMS.delay[0],
    y: FX_DEFAULT_PARAMS.delay[1],
  };
  private solo = new Set<string>();
  private sidechain: SidechainSettings = { source: null, dest: null, length: 40, shape: 50 };
  private outputComp = { drive: 0, speed: 50 };
  /** Samples recorded / chopped on the panel (this browser only, not persisted). */
  private localPadBuffers = new Map<string, AudioBuffer>();

  /** P6: a pad plays this local buffer (panel SAMPLE / CHOP); null = back to the kit sound. */
  setLocalPadBuffer(label: string, buffer: AudioBuffer | null): void {
    if (buffer) this.localPadBuffers.set(label, buffer);
    else this.localPadBuffers.delete(label);
  }

  getLocalPadBuffer(label: string): AudioBuffer | undefined {
    return this.localPadBuffers.get(label);
  }

  /** The buffer a pad plays now (local sample first, then the loaded kit sample), or null. */
  getPadBuffer(label: string): AudioBuffer | null {
    const local = this.localPadBuffers.get(label);
    if (local) return local;
    const id = this.getPadSampleId(label);
    return (id && this.buffers.get(id)) || null;
  }

  /** P6: the audio context, created on demand (sampling needs it). */
  audioContext(): AudioContext | null {
    return this.ensureContext();
  }

  /** FX send of one group, 0–100 (the FADER →FX value, P4). */
  setFxSend(group: string, value: number): void {
    this.fxSends.set(group, Math.max(0, Math.min(100, value)));
    if (value > 0) this.ensureFx();
    const strip = this.strips.get(group);
    if (strip) strip.send.gain.value = this.sendGain(group);
  }

  getFxSend(group: string): number {
    return this.fxSends.get(group) ?? 0;
  }

  /** The one master send effect (§11) and its X / Y (0–100). */
  setFx(effect: FxEffect, x: number, y: number): void {
    this.fxSelection = { effect, x, y };
    this.fx?.select(effect, x, y);
  }

  getFx(): { effect: FxEffect; x: number; y: number } {
    return { ...this.fxSelection };
  }

  /** Punch-in FX held now (§11.7). */
  setPunchFx(punches: readonly ActivePunch[]): void {
    if (punches.length === 0 && !this.fx) return;
    this.ensureFx()?.setPunches(punches);
  }

  getPunchFx(): ActivePunch[] {
    return this.fx ? [...this.fx.punches] : [];
  }

  /** FX + GROUP solo (§11): only these groups sound; empty = no solo. */
  setSolo(groups: readonly string[]): void {
    this.solo = new Set(groups);
    for (const [g, strip] of this.strips) strip.mute.gain.value = this.muteGain(g);
  }

  getSolo(): string[] {
    return [...this.solo];
  }

  /** SHIFT + FX (§11.9): master compressor drive (X) / speed (Y), 0–100. */
  setOutputCompressor(drive: number, speed: number): void {
    this.outputComp = { drive, speed };
    if (drive > 0 || this.fx) this.ensureFx();
    this.applyOutputComp();
  }

  getOutputCompressor(): { drive: number; speed: number } {
    return { ...this.outputComp };
  }

  /** §11.9.1: note-triggered sidechain (source sound → destination group). */
  setSidechain(settings: SidechainSettings): void {
    this.sidechain = { ...settings };
  }

  getSidechain(): SidechainSettings {
    return { ...this.sidechain };
  }

  private sendGain(group: string): number {
    return (this.fxSends.get(group) ?? 0) / 100;
  }

  private muteGain(group: string): number {
    return this.solo.size === 0 || this.solo.has(group) ? 1 : 0;
  }

  private applyOutputComp(): void {
    if (!this.drive) return;
    const s = compressorSettings(this.outputComp.drive, this.outputComp.speed);
    // Drive 0 = the old fixed master path (unity into the compressor).
    this.drive.gain.value = this.outputComp.drive > 0 ? s.preGain : 1;
    const comp = this.master as (DynamicsCompressorNode & Partial<DynamicsCompressorNode>) | null;
    if (comp?.attack) comp.attack.value = s.attack;
    if (comp?.release) comp.release.value = s.release;
  }

  /** Splices the FX bus and the punch-in insert into the master path (first use only). */
  private ensureFx(): FxEngine | null {
    if (this.fx) return this.fx;
    const context = this.ensureContext();
    const output = this.output;
    const master = this.master;
    if (!context || !output || !master) return null;
    const fx = new FxEngine(context, () => this.projectBpm);
    const drive = context.createGain();
    (output as { disconnect?: () => void }).disconnect?.();
    output.connect(fx.punchIn);
    fx.punchOut.connect(drive);
    drive.connect(master);
    fx.busOut.connect(output);
    this.fx = fx;
    this.drive = drive;
    fx.select(this.fxSelection.effect, this.fxSelection.x, this.fxSelection.y);
    for (const strip of this.strips.values()) strip.send.connect(fx.busIn);
    this.applyOutputComp();
    return fx;
  }

  /** Sidechain: a note of the source sound ducks the destination group (近似). */
  private duckFor(padLabel: string | undefined, start: number): void {
    const sc = this.sidechain;
    if (!padLabel || !sc.source || !sc.dest || padLabel !== sc.source) return;
    const strip = this.stripFor(sc.dest) ?? this.forceStrip(sc.dest);
    if (!strip) return;
    const g = strip.duck.gain;
    const len = duckSeconds(sc.length);
    const hold = len * (sc.shape / 100) * 0.7;
    g.cancelScheduledValues?.(start);
    g.setValueAtTime(0.1, start);
    g.setValueAtTime(0.1, start + hold);
    if (g.linearRampToValueAtTime) g.linearRampToValueAtTime(1, start + len);
    else g.value = 1;
  }

  private forceStrip(group: string): GroupStrip | null {
    if (!GROUP_IDS.has(group)) return null;
    if (!this.groupMixes.has(group)) {
      this.groupMixes.set(group, {
        gain: 1,
        pan: 0,
        lpfHz: 20000,
        hpfHz: 20,
        semitones: 0,
        velocityScale: 1,
        attack: 0,
        releaseScale: 1,
      });
    }
    return this.stripFor(group);
  }

  /** P5: the sound edit of one pad (null = defaults). Local playback only. */
  setPadVoice(label: string, voice: SynthPadVoice | null): void {
    if (voice) this.padVoices.set(label, voice);
    else this.padVoices.delete(label);
  }

  getPadVoice(label: string): SynthPadVoice | undefined {
    return this.padVoices.get(label);
  }

  /** P5: the project tempo the time page stretches to. */
  setProjectBpm(bpm: number): void {
    if (Number.isFinite(bpm) && bpm > 0) this.projectBpm = bpm;
  }

  /** The catalog sample a pad plays now (override, else the active kit), or null. */
  getPadSampleId(label: string): string | null {
    const kits = this.getCatalog()?.kits ?? [];
    const kit = kits.find((k) => k.id === this.activeKitId) ?? kits[0];
    return this.padOverrides[label] ?? kit?.pads[label] ?? null;
  }

  /** VOLUME knob 0–100 → master output level (local browser sound only). */
  setMasterVolume(volume: number): void {
    this.masterLevel = (MASTER_MAX * Math.max(0, Math.min(100, volume))) / 100;
    if (this.output) this.output.gain.value = this.masterLevel;
  }

  getMasterLevel(): number {
    return this.masterLevel;
  }

  /** FADER mix of one group (A–D): level, pan, LPF / HPF, pitch, velocity, envelope (近似). */
  setGroupMix(group: string, mix: SynthGroupMix): void {
    this.groupMixes.set(group, mix);
    const strip = this.strips.get(group);
    if (strip) this.applyStrip(strip, mix);
  }

  getGroupMix(group: string): SynthGroupMix | undefined {
    return this.groupMixes.get(group);
  }

  private applyStrip(strip: GroupStrip, mix: SynthGroupMix): void {
    strip.input.gain.value = Math.max(0, mix.gain);
    strip.hpf.frequency.value = mix.hpfHz;
    strip.lpf.frequency.value = mix.lpfHz;
    if (strip.pan) strip.pan.pan.value = Math.max(-1, Math.min(1, mix.pan));
  }

  private stripFor(group: string): GroupStrip | null {
    const existing = this.strips.get(group);
    if (existing) return existing;
    const context = this.context;
    const output = this.output;
    const mix = this.groupMixes.get(group);
    if (!context || !output || !mix) return null;
    const input = context.createGain();
    const hpf = context.createBiquadFilter();
    hpf.type = "highpass";
    const lpf = context.createBiquadFilter();
    lpf.type = "lowpass";
    const pan =
      typeof (context as Partial<AudioContext>).createStereoPanner === "function"
        ? context.createStereoPanner()
        : null;
    const duck = context.createGain();
    const mute = context.createGain();
    const send = context.createGain();
    input.connect(hpf);
    hpf.connect(lpf);
    if (pan) {
      lpf.connect(pan);
      pan.connect(duck);
    } else {
      lpf.connect(duck);
    }
    duck.connect(mute);
    mute.connect(output);
    mute.connect(send);
    mute.gain.value = this.muteGain(group);
    send.gain.value = this.sendGain(group);
    if (this.fx) send.connect(this.fx.busIn);
    const strip = { input, hpf, lpf, pan, duck, mute, send };
    this.strips.set(group, strip);
    this.applyStrip(strip, mix);
    return strip;
  }

  enable(): void {
    this.ensureContext();
    if (this.context) {
      void this.context.resume();
    }
    this.enabled = true;
    void this.loadCatalog().then((catalog) => {
      if (catalog) {
        void this.preloadKit(this.activeKitId);
      }
    });
  }

  disable(): void {
    this.enabled = false;
  }

  tap(): { context: AudioContext; node: AudioNode } | null {
    return this.context && this.master ? { context: this.context, node: this.master } : null;
  }

  private ensureContext(): AudioContext | null {
    if (!this.context && typeof window !== "undefined") {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.context = new Ctor();
      this.master = this.context.createDynamicsCompressor();
      this.output = this.context.createGain();
      this.output.gain.value = this.masterLevel;
      this.output.connect(this.master).connect(this.context.destination);
      this.noise = this.createNoiseBuffer(this.context);
    }
    return this.context;
  }

  private resolveAssetUrl(relativePath: string): string {
    const base = (import.meta.env?.BASE_URL ?? "/").replace(/\/?$/, "/");
    return `${base}samples/cc0/${relativePath.replace(/^\/+/, "")}`;
  }

  /** Register or override a decoded audio buffer for a given sample ID or legacy role. */
  setSampleBuffer(roleOrId: string, buffer: AudioBuffer): void {
    this.buffers.set(roleOrId, buffer);
  }

  getCatalog(): SampleCatalog | null {
    return this.catalog;
  }

  getActiveKitId(): string {
    return this.activeKitId;
  }

  getActiveKit(): SampleKitPreset | null {
    if (!this.catalog || this.catalog.kits.length === 0) return null;
    return this.catalog.kits.find((kit) => kit.id === this.activeKitId) ?? this.catalog.kits[0] ?? null;
  }

  getPadOverrides(): Record<string, string> {
    return { ...this.padOverrides };
  }

  setKit(kitId: string): void {
    this.activeKitId = kitId;
    persistStorage(KIT_STORAGE_KEY, kitId);
    if (this.catalog) {
      void this.preloadKit(kitId);
    }
  }

  setPadSample(pad: string, sampleId: string | null): void {
    if (sampleId === null) {
      delete this.padOverrides[pad];
    } else {
      this.padOverrides[pad] = sampleId;
      if (this.context) {
        void this.ensureSampleLoaded(sampleId);
      }
    }
    persistStorage(PAD_OVERRIDES_STORAGE_KEY, JSON.stringify(this.padOverrides));
  }

  resetPadOverrides(): void {
    this.padOverrides = {};
    persistStorage(PAD_OVERRIDES_STORAGE_KEY, "{}");
  }

  /** Lazily fetch and index catalog.json once; safe when fetch is unavailable. */
  loadCatalog(): Promise<SampleCatalog | null> {
    if (this.catalog) return Promise.resolve(this.catalog);
    if (this.catalogPromise) return this.catalogPromise;
    if (typeof fetch !== "function") return Promise.resolve(null);

    this.catalogPromise = fetch(this.resolveAssetUrl("catalog.json"))
      .then(async (res) => {
        if (!res.ok) return null;
        const parsed = (await res.json()) as SampleCatalog;
        if (!parsed || !Array.isArray(parsed.samples) || !Array.isArray(parsed.kits)) {
          return null;
        }
        this.catalog = parsed;
        this.sampleById.clear();
        for (const sample of parsed.samples) {
          this.sampleById.set(sample.id, sample);
        }
        if (!parsed.kits.some((k) => k.id === this.activeKitId) && parsed.kits[0]) {
          this.activeKitId = parsed.kits[0].id;
        }
        return parsed;
      })
      .catch(() => null);

    return this.catalogPromise;
  }

  /** Fetch and decode a single sample on demand, deduplicated across concurrent callers. */
  ensureSampleLoaded(sampleId: string): Promise<AudioBuffer | null> {
    const existing = this.buffers.get(sampleId);
    if (existing) return Promise.resolve(existing);

    const pending = this.inFlight.get(sampleId);
    if (pending) return pending;

    const context = this.ensureContext();
    const spec = this.sampleById.get(sampleId);
    if (!context || !spec || typeof fetch !== "function" || typeof context.decodeAudioData !== "function") {
      return Promise.resolve(null);
    }

    const promise = fetch(this.resolveAssetUrl(spec.file))
      .then(async (res) => {
        if (!res.ok) return null;
        const raw = await res.arrayBuffer();
        const decoded = await context.decodeAudioData(raw);
        this.buffers.set(sampleId, decoded);
        return decoded;
      })
      .catch(() => null)
      .finally(() => {
        this.inFlight.delete(sampleId);
      });

    this.inFlight.set(sampleId, promise);
    return promise;
  }

  /** Preload only the active kit's pads, role defaults, and any user pad overrides. */
  async preloadKit(kitId = this.activeKitId): Promise<void> {
    const catalog = this.catalog ?? (await this.loadCatalog());
    if (!catalog) return;
    const kit = catalog.kits.find((k) => k.id === kitId) ?? catalog.kits[0];
    if (!kit) return;

    const ids = new Set<string>([
      ...Object.values(kit.pads),
      ...Object.values(kit.roles),
      ...Object.values(this.padOverrides),
    ]);
    await Promise.allSettled(Array.from(ids, (id) => this.ensureSampleLoaded(id)));
  }

  /** Audition any sample from the 200+ catalog immediately, fetching it on demand if needed. */
  async auditionSample(sampleId: string, velocity = 100, note?: number): Promise<void> {
    this.ensureContext();
    if (this.context) {
      void this.context.resume();
    }
    this.enabled = true;
    await this.loadCatalog();
    const buffer = await this.ensureSampleLoaded(sampleId);
    if (!buffer || !this.context) return;
    const spec = this.sampleById.get(sampleId);
    const now = this.context.currentTime + 0.005;
    this.playSampleBuffer(buffer, spec ?? { gain: 0.85 }, velocity, note, now);
  }

  private resolveTargetSampleId(role: InstrumentRole | string, padLabel?: string): string | null {
    const kit = this.getActiveKit();
    if (padLabel) {
      const override = this.padOverrides[padLabel];
      if (override) return override;
      const fromKit = kit?.pads[padLabel];
      if (fromKit) return fromKit;
    }
    if (kit) {
      const roleKey = role === "other" ? "keys" : role;
      const fromRole = kit.roles[roleKey];
      if (fromRole) return fromRole;
    }
    return null;
  }

  private createNoiseBuffer(context: AudioContext): AudioBuffer {
    const length = context.sampleRate;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private envelope(level: number, decay: number, start: number): GainNode {
    const context = this.context;
    const output = this.output;
    if (!context || !output) {
      throw new Error("BrowserSynth not initialized");
    }
    const gain = context.createGain();
    const attack = this.voiceAttack;
    const end = start + Math.max(attack + 0.01, decay * this.voiceRelease);
    if (attack > 0 && gain.gain.linearRampToValueAtTime) {
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(level, start + attack);
    } else {
      gain.gain.setValueAtTime(level, start);
    }
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    gain.connect(this.voiceOut ?? output);
    return gain;
  }

  private triggerNoise(
    filterType: BiquadFilterType,
    frequency: number,
    level: number,
    decay: number,
    start: number,
    q = 0.8,
  ): void {
    if (!this.context || !this.noise) return;
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    const filter = this.context.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency * this.transpose;
    filter.Q.value = q;
    source.connect(filter).connect(this.envelope(level, decay, start));
    source.start(start);
    source.stop(start + decay + 0.05);
  }

  private triggerTone(
    type: OscillatorType,
    from: number,
    to: number,
    level: number,
    decay: number,
    start: number,
    glide = decay,
  ): void {
    if (!this.context) return;
    const oscillator = this.context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from * this.transpose, start);
    if (to !== from) {
      oscillator.frequency.exponentialRampToValueAtTime(to * this.transpose, start + glide);
    }
    oscillator.connect(this.envelope(level, decay, start));
    oscillator.start(start);
    oscillator.stop(start + decay + 0.05);
  }

  private playSampleBuffer(
    buffer: AudioBuffer,
    spec: FallbackSpec,
    velocity: number,
    note: number | undefined,
    start: number,
  ): void {
    const context = this.context;
    const output = this.output;
    if (!context || !output) return;

    if (spec.chokeGroup === "hat" && this.activeOpenHat) {
      const openHat = this.activeOpenHat;
      this.activeOpenHat = null;
      try {
        openHat.gain.gain.cancelScheduledValues?.(start);
        openHat.gain.gain.setValueAtTime(Math.max(0.0001, openHat.gain.gain.value || 0.5), start);
        openHat.gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.025);
        openHat.source.stop(start + 0.03);
      } catch {
        // Ignore nodes that have already stopped.
      }
    }

    const padLabel = this.voicePad;
    const voice = padLabel ? this.padVoices.get(padLabel) : undefined;
    const source = context.createBufferSource();
    source.buffer = voice?.reverse ? this.reversed(buffer) : buffer;
    if (spec.rootNote !== undefined && note !== undefined) {
      const rate = 2 ** ((note - spec.rootNote) / 12);
      source.playbackRate.value = Math.max(0.25, Math.min(4, rate)) * this.transpose;
    } else if (this.transpose !== 1) {
      source.playbackRate.value = this.transpose;
    }

    // P5 sound edit (近似): trim window, stretch (playback rate), pitch, pan, mono / legato,
    // mute group. Without a pad voice nothing below changes the old behaviour.
    const full = buffer.duration || 0;
    let offset = 0;
    let playWindow: number | undefined;
    if (voice && full > 0) {
      offset = Math.min(full * 0.99, full * voice.trimStart);
      const trimmed = Math.max(0.001, (full - offset) * voice.trimLength);
      playWindow = Math.max(0.001, trimmed * voice.releaseFraction);
      let rate = source.playbackRate.value * 2 ** (voice.semitones / 12);
      if (voice.stretchBpm) rate *= this.projectBpm / voice.stretchBpm;
      if (voice.stretchBars) rate *= trimmed / ((voice.stretchBars * 4 * 60) / this.projectBpm);
      source.playbackRate.value = Math.max(0.0625, Math.min(16, rate));
      if (padLabel && (voice.mono || voice.legato)) {
        const prev = this.activeByPad.get(padLabel);
        if (prev) {
          if (voice.legato) {
            const played = (start - prev.startedAt) * prev.rate;
            if (played >= 0 && played < prev.duration) offset = Math.min(full * 0.99, prev.offset + played);
          }
          this.cut(prev, start);
        }
      }
      if (voice.chokeKey) {
        const prev = this.activeByChoke.get(voice.chokeKey);
        if (prev) this.cut(prev, start);
      }
    }

    const gain = context.createGain();
    const level = Math.max(0.05, (velocity / 127) ** 1.2) * spec.gain * (voice ? voice.gain : 1);
    const attack = voice && voice.attackSec > 0 ? voice.attackSec : this.voiceAttack;
    if (attack > 0 && gain.gain.linearRampToValueAtTime) {
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(level, start + attack);
    } else {
      gain.gain.setValueAtTime(level, start);
    }
    let voiceIn: AudioNode = gain;
    if (voice && voice.pan !== 0 && typeof context.createStereoPanner === "function") {
      const panner = context.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, voice.pan));
      gain.connect(panner);
      voiceIn = panner;
    }
    source.connect(gain);
    voiceIn.connect(this.voiceOut ?? output);

    // REL (近似): < 1 shortens the sound with a fade; > 1 lengthens a decaying voice.
    const decay =
      spec.decay !== undefined
        ? spec.decay * this.voiceRelease
        : this.voiceRelease < 1
          ? Math.max(0.03, (buffer.duration || 1) * this.voiceRelease)
          : undefined;
    if (decay !== undefined) {
      const holdUntil = start + Math.max(attack, Math.min(0.06, decay * 0.15));
      gain.gain.setValueAtTime(level, holdUntil);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(decay, holdUntil - start + 0.01));
      this.startSource(source, start, offset, playWindow);
      source.stop(start + Math.max(decay, holdUntil - start + 0.01) + 0.05);
    } else {
      this.startSource(source, start, offset, playWindow);
      if (
        voice &&
        playWindow !== undefined &&
        voice.releaseFraction < 1 &&
        gain.gain.exponentialRampToValueAtTime
      ) {
        // Release (近似): fade over the last part of the window.
        const end = start + playWindow / source.playbackRate.value;
        gain.gain.setValueAtTime(level, Math.max(start + attack, end - 0.05));
        gain.gain.exponentialRampToValueAtTime(0.0001, end);
      }
    }
    if (voice) {
      const active: ActiveVoice = {
        source,
        gain,
        startedAt: start,
        offset,
        rate: source.playbackRate.value,
        duration: full,
      };
      if (padLabel && (voice.mono || voice.legato)) this.activeByPad.set(padLabel, active);
      if (voice.chokeKey) this.activeByChoke.set(voice.chokeKey, active);
    }

    if (spec.chokeGroup === "openhat") {
      this.activeOpenHat = { source, gain };
      source.onended = () => {
        if (this.activeOpenHat?.source === source) {
          this.activeOpenHat = null;
        }
      };
    }
  }

  private startSource(source: AudioBufferSourceNode, start: number, offset: number, length?: number): void {
    if (offset > 0 || length !== undefined) source.start(start, offset, length);
    else source.start(start);
  }

  /** Stop a voice quickly (mono / legato retrigger, mute group). */
  private cut(voice: ActiveVoice, at: number): void {
    try {
      voice.gain.gain.cancelScheduledValues?.(at);
      voice.gain.gain.setValueAtTime(Math.max(0.0001, voice.gain.gain.value || 0.5), at);
      voice.gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.015);
      voice.source.stop(at + 0.02);
    } catch {
      // Already stopped.
    }
  }

  private reversed(buffer: AudioBuffer): AudioBuffer {
    const cached = this.reversedBuffers.get(buffer);
    if (cached) return cached;
    const context = this.context;
    if (!context || !buffer.numberOfChannels || typeof buffer.getChannelData !== "function") return buffer;
    const copy = context.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const from = buffer.getChannelData(ch);
      const to = copy.getChannelData(ch);
      for (let i = 0; i < from.length; i++) to[i] = from[from.length - 1 - i] ?? 0;
    }
    this.reversedBuffers.set(buffer, copy);
    return copy;
  }

  /**
   * `semitones` shifts the whole voice (KEYS mode, §9.3): sample playbackRate, synth
   * oscillator / filter frequencies. 0 = unchanged.
   */
  trigger(
    role: InstrumentRole | string,
    velocity: number,
    note?: number,
    padLabel?: string,
    semitones = 0,
  ): void {
    if (!this.enabled || !this.context) return;
    const group = padLabel?.[0];
    const mix = group && GROUP_IDS.has(group) ? this.groupMixes.get(group) : undefined;
    const routed =
      group !== undefined &&
      GROUP_IDS.has(group) &&
      (mix !== undefined || this.fx !== null || this.solo.size > 0 || this.sidechain.dest === group);
    const strip = routed && group ? (this.stripFor(group) ?? this.forceStrip(group)) : null;
    this.duckFor(padLabel, this.context.currentTime + 0.005);
    this.transpose = 2 ** ((semitones + (mix?.semitones ?? 0)) / 12);
    this.voiceOut = strip?.input ?? null;
    this.voiceAttack = mix?.attack ?? 0;
    this.voiceRelease = mix?.releaseScale ?? 1;
    this.voicePad = padLabel ?? null;
    const vel = mix ? Math.max(1, Math.min(127, Math.round(velocity * mix.velocityScale))) : velocity;
    try {
      this.triggerVoice(role, vel, note, padLabel);
    } finally {
      this.transpose = 1;
      this.voiceOut = null;
      this.voiceAttack = 0;
      this.voiceRelease = 1;
      this.voicePad = null;
    }
  }

  private triggerVoice(
    role: InstrumentRole | string,
    velocity: number,
    note?: number,
    padLabel?: string,
  ): void {
    if (!this.context) return;
    const now = this.context.currentTime + 0.005;

    const local = padLabel ? this.localPadBuffers.get(padLabel) : undefined;
    if (local) {
      this.playSampleBuffer(local, { gain: 0.9 }, velocity, undefined, now);
      return;
    }

    const targetId = this.resolveTargetSampleId(role, padLabel);
    if (targetId) {
      const buffer = this.buffers.get(targetId);
      if (buffer) {
        const spec = this.sampleById.get(targetId) ?? DEFAULT_ROLE_SPECS[role] ?? { gain: 0.85 };
        // Only pitch-shift melodic hits when no explicit padLabel is locking a drum/pad one-shot,
        // or when the pad itself is a pitched bass/keys/winds sample played via chromatic note.
        const pitchNote =
          spec.rootNote !== undefined
            ? padLabel
              ? spec.rootNote
              : (note ?? (role === "bass" ? 36 : 60))
            : undefined;
        this.playSampleBuffer(buffer, spec, velocity, pitchNote, now);
        return;
      }
      void this.ensureSampleLoaded(targetId);
    }

    const legacyBuffer = this.buffers.get(role);
    if (legacyBuffer) {
      const fallbackSpec = DEFAULT_ROLE_SPECS[role] ?? { gain: 0.85 };
      const pitchNote =
        fallbackSpec.rootNote !== undefined ? (note ?? (role === "bass" ? 36 : 60)) : undefined;
      this.playSampleBuffer(legacyBuffer, fallbackSpec, velocity, pitchNote, now);
      return;
    }

    const level = Math.max(0.05, (velocity / 127) ** 1.3);
    switch (role) {
      case "kick":
        this.triggerTone("sine", 155, 46, level, 0.42, now, 0.09);
        break;
      case "snare":
        this.triggerNoise("bandpass", 1900, level * 0.9, 0.2, now, 0.7);
        this.triggerTone("triangle", 200, 170, level * 0.5, 0.11, now);
        break;
      case "clap":
        for (const offset of [0, 0.011, 0.023]) {
          this.triggerNoise("bandpass", 1300, level * 0.7, 0.03, now + offset, 1.2);
        }
        this.triggerNoise("bandpass", 1200, level * 0.6, 0.18, now + 0.03, 1);
        break;
      case "rim":
        this.triggerTone("square", 1750, 1700, level * 0.25, 0.035, now);
        this.triggerNoise("bandpass", 3000, level * 0.4, 0.03, now, 2);
        break;
      case "hat":
        this.triggerNoise("highpass", 8000, level * 0.5, 0.055, now);
        break;
      case "openhat":
        this.triggerNoise("highpass", 7500, level * 0.45, 0.36, now);
        break;
      case "ride":
        this.triggerNoise("highpass", 6200, level * 0.25, 0.9, now);
        this.triggerTone("square", 3150, 3150, level * 0.04, 0.5, now);
        this.triggerTone("square", 4730, 4730, level * 0.03, 0.4, now);
        break;
      case "crash":
        this.triggerNoise("highpass", 4200, level * 0.5, 1.5, now);
        break;
      case "tom":
        this.triggerTone("sine", 190, 105, level, 0.32, now, 0.25);
        break;
      case "perc":
        this.triggerTone("sine", 430, 260, level * 0.8, 0.17, now, 0.08);
        break;
      case "bass":
        this.triggerBass(note ?? 36, level, now);
        break;
      case "keys": {
        const hz = midiToHz(note ?? 60);
        this.triggerTone("triangle", hz, hz, level * 0.35, 0.7, now);
        this.triggerTone("triangle", hz * 1.004, hz * 1.004, level * 0.25, 0.7, now);
        break;
      }
      default: {
        const hz = midiToHz(note ?? 60);
        this.triggerTone("triangle", hz, hz, level * 0.3, 0.2, now);
      }
    }
  }

  private triggerBass(note: number, level: number, start: number): void {
    if (!this.context) return;
    const oscillator = this.context.createOscillator();
    oscillator.type = "sawtooth";
    oscillator.frequency.value = midiToHz(note) * this.transpose;
    const filter = this.context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1100 * this.transpose, start);
    filter.frequency.exponentialRampToValueAtTime(220 * this.transpose, start + 0.3);
    oscillator.connect(filter).connect(this.envelope(level * 0.6, 0.5, start));
    oscillator.start(start);
    oscillator.stop(start + 0.55);
  }
}
