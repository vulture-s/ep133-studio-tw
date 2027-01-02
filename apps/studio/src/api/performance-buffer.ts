import { noteToPad } from "@ep133/core/device";
import type { PlaybackPass } from "@/api/types";
import { useDeviceStore } from "@/stores/device-store";
import { realtimeBus } from "@/stores/realtime-bus";
import { useStudioStore } from "@/stores/studio-store";

export const PERFORMANCE_WINDOW_MS = 60_000;
export const PERFORMANCE_MAX_EVENTS = 2048;
export const CC_THIN_MS = 30;
export const CC_MIN_DELTA = 3;
export const LOW_VELOCITY_THRESHOLD = 25;
export const MAX_LISTENING_WINDOW_MS = 20_000;
export const MIN_LISTENING_WINDOW_MS = 1_000;

export type PerformanceSource = "midi" | "panel";

export interface PerformanceEvent {
  tMs: number;
  type: "note_on" | "note_off" | "cc" | "transport";
  source: PerformanceSource;
  ch?: number;
  note?: number;
  pad?: string | null;
  vel?: number;
  cc?: number;
  val?: number;
  playing?: boolean;
  bpm?: number | null;
}

export type ClockSource = "studio_pass" | "device_clock" | "free_ioi";

export interface PadTimingSummary {
  pad: string;
  hits: number;
  minVel: number;
  avgVel: number;
  maxVel: number;
  lowVelHits: number;
  avgOffsetMs: number | null;
}

export interface TimingSnapshot {
  clockSource: ClockSource;
  bpm: number | null;
  windowStartMs: number;
  windowEndMs: number;
  latencyCompensationMs: number;
  totalHits: number;
  avgOffsetMs: number | null;
  jitterMs: number | null;
  avgIoiMs: number | null;
  ioiStdMs: number | null;
  lowVelocityThreshold: number;
  lowVelocityHits: number;
  lowVelocityPads: string[];
  perPad: PadTimingSummary[];
  stepGrid16: number[] | null;
  ccSummary: Array<{ ch: number; cc: number; count: number; min: number; max: number; last: number }>;
}

export interface ListeningSession {
  id: string;
  startedAtMs: number;
  endsAtMs: number;
  durationMs: number;
  bpm: number | null;
  durationBars: number | null;
  countInBars: number;
}

export interface DeviceTelemetryStatus {
  connected: boolean;
  port: string | null;
  simulated: boolean;
  lastMidiAgoMs: number | null;
  clockDetected: boolean;
  clockPlaying: boolean;
  clockBpm: number | null;
  bufferedEvents: number;
  visibilityState: string;
  activeListeningSession: ListeningSession | null;
}

interface CcTrack {
  lastMs: number;
  lastVal: number;
  lastDir: -1 | 0 | 1;
}

export class PerformanceBuffer {
  private events: PerformanceEvent[] = [];
  private ccState = new Map<string, CcTrack>();
  private sessions = new Map<string, ListeningSession>();
  private activeSessionId: string | null = null;
  private lastMidiMs: number | null = null;
  private lastClockMs: number | null = null;
  private lastClockBpm: number | null = null;
  private lastClockPlaying = false;
  private sessionSeq = 0;

  constructor(private readonly now: () => number = () => Date.now()) {}

  private prune(currentMs: number): void {
    const cutoff = currentMs - PERFORMANCE_WINDOW_MS;
    let drop = 0;
    while (drop < this.events.length && (this.events[drop]?.tMs ?? currentMs) < cutoff) {
      drop += 1;
    }
    if (drop > 0) {
      this.events.splice(0, drop);
    }
    if (this.events.length > PERFORMANCE_MAX_EVENTS) {
      this.events.splice(0, this.events.length - PERFORMANCE_MAX_EVENTS);
    }
  }

  private push(ev: PerformanceEvent): void {
    this.events.push(ev);
    this.prune(ev.tMs);
  }

  recordNote(
    note: number,
    velocity: number,
    on: boolean,
    channel = 1,
    source: PerformanceSource = "midi",
    tMs = this.now(),
  ): void {
    if (source === "midi") this.lastMidiMs = tMs;
    const pad = channel === 1 ? (noteToPad(note)?.label ?? null) : null;
    this.push({
      tMs,
      type: on && velocity > 0 ? "note_on" : "note_off",
      source,
      ch: channel,
      note,
      pad,
      vel: velocity,
    });
  }

  recordCc(
    controller: number,
    value: number,
    channel = 1,
    source: PerformanceSource = "midi",
    tMs = this.now(),
  ): boolean {
    if (source === "midi") this.lastMidiMs = tMs;
    const key = `${channel}:${controller}`;
    const prev = this.ccState.get(key);
    const dir: -1 | 0 | 1 = prev ? (value > prev.lastVal ? 1 : value < prev.lastVal ? -1 : 0) : 0;
    if (prev) {
      const dt = tMs - prev.lastMs;
      const delta = Math.abs(value - prev.lastVal);
      const reversed = prev.lastDir !== 0 && dir !== 0 && dir !== prev.lastDir;
      const endpoint = value === 0 || value === 127;
      if (dt < CC_THIN_MS && delta < CC_MIN_DELTA && !reversed && !endpoint) {
        return false;
      }
    }
    this.ccState.set(key, { lastMs: tMs, lastVal: value, lastDir: dir || prev?.lastDir || 0 });
    this.push({
      tMs,
      type: "cc",
      source,
      ch: channel,
      cc: controller,
      val: value,
    });
    return true;
  }

  recordTransport(playing: boolean, bpm: number | null, tMs = this.now()): void {
    this.lastMidiMs = tMs;
    this.lastClockMs = tMs;
    this.lastClockPlaying = playing;
    if (bpm !== null) this.lastClockBpm = bpm;
    this.push({
      tMs,
      type: "transport",
      source: "midi",
      playing,
      bpm,
    });
  }

  getRecentLog(opts: { lastSeconds?: number; maxEvents?: number; includeCC?: boolean } = {}): {
    windowSeconds: number;
    totalBuffered: number;
    events: PerformanceEvent[];
  } {
    const currentMs = this.now();
    this.prune(currentMs);
    const windowSeconds = Math.max(1, Math.min(60, opts.lastSeconds ?? 15));
    const maxEvents = Math.max(1, Math.min(500, opts.maxEvents ?? 120));
    const includeCC = opts.includeCC ?? true;
    const cutoff = currentMs - windowSeconds * 1000;
    const filtered = this.events.filter((e) => e.tMs >= cutoff && (includeCC || e.type !== "cc"));
    const events = filtered.length > maxEvents ? filtered.slice(filtered.length - maxEvents) : filtered;
    return {
      windowSeconds,
      totalBuffered: this.events.length,
      events,
    };
  }

  createListeningSession(
    opts: {
      durationBars?: number | null;
      bpm?: number | null;
      countInBars?: number;
      durationSeconds?: number | null;
    } = {},
  ): ListeningSession {
    const currentMs = this.now();
    const countInBars = Math.max(0, Math.min(2, Math.round(opts.countInBars ?? 1)));
    const bpm = opts.bpm && opts.bpm > 0 ? opts.bpm : this.lastClockBpm;
    let rawDurationMs: number;
    if (typeof opts.durationSeconds === "number" && opts.durationSeconds > 0) {
      rawDurationMs = opts.durationSeconds * 1000;
    } else {
      const bars = Math.max(1, Math.min(8, Math.round(opts.durationBars ?? 4)));
      const effectiveBpm = bpm && bpm > 0 ? bpm : 120;
      const barMs = (60_000 / effectiveBpm) * 4;
      rawDurationMs = (bars + countInBars) * barMs;
    }
    const durationMs = Math.max(
      MIN_LISTENING_WINDOW_MS,
      Math.min(MAX_LISTENING_WINDOW_MS, Math.round(rawDurationMs)),
    );
    this.sessionSeq += 1;
    const id = `listen-${this.sessionSeq}`;
    const session: ListeningSession = {
      id,
      startedAtMs: currentMs,
      endsAtMs: currentMs + durationMs,
      durationMs,
      bpm: bpm ?? null,
      durationBars: opts.durationBars ?? null,
      countInBars,
    };
    this.sessions.set(id, session);
    this.activeSessionId = id;
    if (this.sessions.size > 12) {
      const oldest = this.sessions.keys().next().value;
      if (oldest && oldest !== id) this.sessions.delete(oldest);
    }
    return session;
  }

  getSession(id: string): ListeningSession | null {
    return this.sessions.get(id) ?? null;
  }

  getActiveSession(): ListeningSession | null {
    if (!this.activeSessionId) return null;
    const session = this.sessions.get(this.activeSessionId) ?? null;
    if (!session || this.now() >= session.endsAtMs) {
      this.activeSessionId = null;
      return null;
    }
    return session;
  }

  analyzeTiming(
    opts: {
      sessionId?: string | null;
      lastSeconds?: number;
      latencyCompensationMs?: number;
      pass?: PlaybackPass | null;
      deviceBpm?: number | null;
    } = {},
  ): TimingSnapshot {
    const currentMs = this.now();
    this.prune(currentMs);

    const session = opts.sessionId ? this.getSession(opts.sessionId) : null;
    const windowStartMs = session
      ? session.startedAtMs
      : currentMs - Math.max(1, Math.min(60, opts.lastSeconds ?? 15)) * 1000;
    const windowEndMs = session ? Math.min(currentMs, session.endsAtMs) : currentMs;
    const latencyCompensationMs = Number.isFinite(opts.latencyCompensationMs)
      ? (opts.latencyCompensationMs as number)
      : 0;

    const slice = this.events.filter((e) => e.tMs >= windowStartMs && e.tMs <= windowEndMs);
    const hits = slice.filter((e) => e.type === "note_on");

    // Resolve timing clock reference: Studio pass > Device MIDI clock > Session BPM > Free IOI
    const passSec = opts.pass?.info.sections[opts.pass.info.order[0] ?? 0];
    let clockSource: ClockSource = "free_ioi";
    let bpm: number | null = null;
    let gridOriginMs: number | null = null;

    if (opts.pass && passSec && passSec.bpm > 0) {
      clockSource = "studio_pass";
      bpm = passSec.bpm;
      gridOriginMs = opts.pass.started_at * 1000;
    } else if (opts.deviceBpm && opts.deviceBpm > 0) {
      clockSource = "device_clock";
      bpm = opts.deviceBpm;
      gridOriginMs = windowStartMs;
    } else if (
      this.lastClockBpm &&
      this.lastClockBpm > 0 &&
      this.lastClockMs !== null &&
      currentMs - this.lastClockMs < 15_000
    ) {
      clockSource = "device_clock";
      bpm = this.lastClockBpm;
      gridOriginMs = windowStartMs;
    } else if (session?.bpm && session.bpm > 0) {
      clockSource = "studio_pass";
      bpm = session.bpm;
      gridOriginMs = session.startedAtMs;
    }

    const stepMs = bpm && bpm > 0 ? 60_000 / bpm / 4 : null;
    const offsets: number[] = [];
    const stepGrid16 = stepMs ? new Array<number>(16).fill(0) : null;

    const perPadMap = new Map<
      string,
      { hits: number; minVel: number; sumVel: number; maxVel: number; lowVelHits: number; offsets: number[] }
    >();

    for (const hit of hits) {
      const label = hit.pad ?? `ch${hit.ch ?? 1}:n${hit.note ?? 0}`;
      const vel = hit.vel ?? 0;
      const entry = perPadMap.get(label) ?? {
        hits: 0,
        minVel: Number.POSITIVE_INFINITY,
        sumVel: 0,
        maxVel: 0,
        lowVelHits: 0,
        offsets: [],
      };
      entry.hits += 1;
      entry.minVel = Math.min(entry.minVel, vel);
      entry.sumVel += vel;
      entry.maxVel = Math.max(entry.maxVel, vel);
      if (vel < LOW_VELOCITY_THRESHOLD) entry.lowVelHits += 1;

      if (stepMs && gridOriginMs !== null) {
        const rel = hit.tMs - latencyCompensationMs - gridOriginMs;
        const nearestStep = Math.round(rel / stepMs);
        const offset = Math.round((rel - nearestStep * stepMs) * 10) / 10;
        offsets.push(offset);
        entry.offsets.push(offset);
        if (stepGrid16) {
          const idx = ((nearestStep % 16) + 16) % 16;
          stepGrid16[idx] = (stepGrid16[idx] ?? 0) + 1;
        }
      }
      perPadMap.set(label, entry);
    }

    const avgOffsetMs = offsets.length > 0 ? round1(mean(offsets)) : null;
    const jitterMs = offsets.length >= 2 ? round1(stdDev(offsets)) : null;

    const iois: number[] = [];
    for (let i = 1; i < hits.length; i += 1) {
      const delta = (hits[i]?.tMs ?? 0) - (hits[i - 1]?.tMs ?? 0);
      if (delta > 30 && delta < 4000) iois.push(delta);
    }
    const avgIoiMs = iois.length > 0 ? round1(mean(iois)) : null;
    const ioiStdMs = iois.length >= 2 ? round1(stdDev(iois)) : null;

    const perPad: PadTimingSummary[] = Array.from(perPadMap.entries())
      .map(([pad, d]) => ({
        pad,
        hits: d.hits,
        minVel: d.minVel === Number.POSITIVE_INFINITY ? 0 : d.minVel,
        avgVel: Math.round(d.sumVel / d.hits),
        maxVel: d.maxVel,
        lowVelHits: d.lowVelHits,
        avgOffsetMs: d.offsets.length > 0 ? round1(mean(d.offsets)) : null,
      }))
      .sort((a, b) => b.hits - a.hits);

    const lowVelocityPads = perPad.filter((p) => p.lowVelHits > 0).map((p) => p.pad);
    const lowVelocityHits = perPad.reduce((sum, p) => sum + p.lowVelHits, 0);

    const ccMap = new Map<
      string,
      { ch: number; cc: number; count: number; min: number; max: number; last: number }
    >();
    for (const ev of slice) {
      if (ev.type !== "cc" || ev.cc === undefined || ev.val === undefined) continue;
      const ch = ev.ch ?? 1;
      const key = `${ch}:${ev.cc}`;
      const existing = ccMap.get(key);
      if (!existing) {
        ccMap.set(key, { ch, cc: ev.cc, count: 1, min: ev.val, max: ev.val, last: ev.val });
      } else {
        existing.count += 1;
        existing.min = Math.min(existing.min, ev.val);
        existing.max = Math.max(existing.max, ev.val);
        existing.last = ev.val;
      }
    }

    return {
      clockSource,
      bpm,
      windowStartMs,
      windowEndMs,
      latencyCompensationMs,
      totalHits: hits.length,
      avgOffsetMs,
      jitterMs,
      avgIoiMs,
      ioiStdMs,
      lowVelocityThreshold: LOW_VELOCITY_THRESHOLD,
      lowVelocityHits,
      lowVelocityPads,
      perPad,
      stepGrid16,
      ccSummary: Array.from(ccMap.values()),
    };
  }

  getTelemetryStatus(connection: {
    connected: boolean;
    port: string | null;
    simulated: boolean;
  }): DeviceTelemetryStatus {
    const currentMs = this.now();
    this.prune(currentMs);
    const clockRecent = this.lastClockMs !== null && currentMs - this.lastClockMs < 15_000;
    const visibilityState =
      typeof document !== "undefined" && typeof document.visibilityState === "string"
        ? document.visibilityState
        : "unknown";
    return {
      connected: connection.connected,
      port: connection.port,
      simulated: connection.simulated,
      lastMidiAgoMs: this.lastMidiMs === null ? null : Math.max(0, currentMs - this.lastMidiMs),
      clockDetected: clockRecent,
      clockPlaying: clockRecent ? this.lastClockPlaying : false,
      clockBpm: clockRecent ? this.lastClockBpm : null,
      bufferedEvents: this.events.length,
      visibilityState,
      activeListeningSession: this.getActiveSession(),
    };
  }

  reset(): void {
    this.events = [];
    this.ccState.clear();
    this.sessions.clear();
    this.activeSessionId = null;
    this.lastMidiMs = null;
    this.lastClockMs = null;
    this.lastClockBpm = null;
    this.lastClockPlaying = false;
    this.sessionSeq = 0;
  }
}

function mean(nums: readonly number[]): number {
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function stdDev(nums: readonly number[]): number {
  const avg = mean(nums);
  const variance = nums.reduce((acc, x) => acc + (x - avg) ** 2, 0) / nums.length;
  return Math.sqrt(variance);
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

const singleton = new PerformanceBuffer();

export function getPerformanceBuffer(): PerformanceBuffer {
  return singleton;
}

/** Subscribe the singleton performance buffer to live MIDI & transport events. */
export function subscribePerformanceBuffer(): () => void {
  const offNote = realtimeBus.onDeviceNote((ev) => {
    singleton.recordNote(ev.note, ev.velocity, ev.on, ev.channel, "midi");
  });
  const offCc = realtimeBus.onDeviceCc((ev) => {
    singleton.recordCc(ev.controller, ev.value, ev.channel, "midi");
  });
  const offServer = realtimeBus.onServerEvent((ev) => {
    if (ev.type === "device_transport") {
      singleton.recordTransport(ev.playing, ev.bpm);
    }
  });
  return () => {
    offNote();
    offCc();
    offServer();
  };
}

/** Helper used by Remote MCP bridge to run a listening window and optionally wait for it. */
export async function runListeningWindow(opts: {
  durationBars?: number | null;
  bpm?: number | null;
  countInBars?: number;
  durationSeconds?: number | null;
  waitForComplete?: boolean;
  latencyCompensationMs?: number;
}): Promise<
  | { status: "completed"; session: ListeningSession; analysis: TimingSnapshot }
  | { status: "listening"; session: ListeningSession }
> {
  const buf = getPerformanceBuffer();
  const deviceBpm = useDeviceStore.getState().deviceTransport?.bpm ?? null;
  const pass = useStudioStore.getState().pass;
  const session = buf.createListeningSession({
    durationBars: opts.durationBars,
    bpm: opts.bpm ?? deviceBpm,
    countInBars: opts.countInBars,
    durationSeconds: opts.durationSeconds,
  });

  if (opts.waitForComplete === false) {
    return { status: "listening", session };
  }

  await new Promise<void>((resolve) => {
    setTimeout(resolve, session.durationMs);
  });

  const analysis = buf.analyzeTiming({
    sessionId: session.id,
    latencyCompensationMs: opts.latencyCompensationMs,
    pass: useStudioStore.getState().pass ?? pass,
    deviceBpm: useDeviceStore.getState().deviceTransport?.bpm ?? deviceBpm,
  });
  return { status: "completed", session, analysis };
}
