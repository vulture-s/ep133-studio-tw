/**
 * Executes the P6 panel effects (FX / punch-in / solo / output / sidechain / SAMPLE / CHOP /
 * tempo match) against the browser synth and the panel sampler. `Ep133Unit` calls
 * {@link runP6Effect}.
 *
 * Red line: nothing here talks to a unit. FX are Web Audio nodes in the browser synth; takes
 * come from the browser microphone (or Studio's own output) and stay in memory as local pad
 * samples (`BrowserSynth.setLocalPadBuffer`) — never uploaded, never written to a device.
 */
import type { GroupId, PadKey } from "@ep133/core/device";
import { chopPoints, estimateBpm, PanelSampler, type SamplerError, sliceBuffer } from "@/audio/panel-sampler";
import { getBrowserSynth } from "@/audio/synth-singleton";
import type { P6Effect } from "./p6-rules";
import type { PanelEffect, PanelStatusKey } from "./panel-machine";

/** Pads a chop fills, in reading order from the top-left (推定, 待實機核對). */
export const CHOP_PAD_ORDER: readonly PadKey[] = [
  "7",
  "8",
  "9",
  "4",
  "5",
  "6",
  "1",
  "2",
  "3",
  ".",
  "0",
  "Enter",
];

export interface P6Io {
  /** Show a status (screen code + translated line). */
  status: (key: PanelStatusKey, value?: string, display?: string) => void;
  setBpm: (bpm: number) => void;
}

interface Slice {
  source: string;
  /** ‰ of the source buffer. */
  start: number;
  end: number;
}

let sampler: PanelSampler | null = null;
let tempoSampler: PanelSampler | null = null;
const slices = new Map<string, Slice>();
/** The audio a chop cuts from, frozen when the chop starts (a re-chop keeps cutting the original). */
const sources = new Map<string, AudioBuffer>();
/** Pads that hold a panel take or slice (this browser session). */
const takes = new Set<string>();

function synthOrNull() {
  try {
    return getBrowserSynth();
  } catch {
    return null;
  }
}

function makeSampler(): PanelSampler {
  return new PanelSampler(
    () => {
      const synth = synthOrNull();
      if (!synth) return null;
      synth.enable();
      return synth.audioContext();
    },
    () => synthOrNull()?.tap()?.node ?? null,
  );
}

const samplerFor = () => {
  sampler ??= makeSampler();
  return sampler;
};

export function hasLocalSample(label: string): boolean {
  return takes.has(label);
}

export function chopSlice(label: string): { start: number; end: number } | null {
  const s = slices.get(label);
  return s ? { start: s.start, end: s.end } : null;
}

/** Tests: forget takes / slices and drop the samplers. */
export function resetP6Effects(): void {
  void sampler?.cancel();
  void tempoSampler?.cancel();
  sampler = null;
  tempoSampler = null;
  slices.clear();
  sources.clear();
  takes.clear();
}

const errorStatus = (e: unknown): PanelStatusKey => {
  const err = e as SamplerError;
  if (err === "denied") return "sampleDenied";
  if (err === "impossibleSource") return "sampleSourceImpossible";
  return "sampleUnsupported";
};

const P6_TYPES = new Set<PanelEffect["type"]>([
  "fxSelect",
  "punchFx",
  "fxSolo",
  "outputComp",
  "sidechain",
  "sampleMode",
  "sampleStart",
  "sampleStop",
  "sampleCancel",
  "tempoMatch",
  "chop",
  "chopLive",
  "chopAdjust",
]);

export function isP6Effect(effect: PanelEffect): effect is P6Effect {
  return P6_TYPES.has(effect.type);
}

function cutSlice(label: string, slice: Slice): boolean {
  const synth = synthOrNull();
  const buffer = sources.get(slice.source);
  const ctx = synth?.audioContext();
  if (!synth || !buffer || !ctx) return false;
  synth.setLocalPadBuffer(label, sliceBuffer(ctx, buffer, slice.start / 1000, slice.end / 1000));
  slices.set(label, slice);
  takes.add(label);
  return true;
}

/** The source pad's audio: frozen on the first chop; a pad that is itself a slice keeps its original. */
function freezeSource(source: string): AudioBuffer | null {
  const frozen = sources.get(source);
  if (frozen) return frozen;
  const buffer = synthOrNull()?.getPadBuffer(source) ?? null;
  if (buffer) sources.set(source, buffer);
  return buffer;
}

export function runP6Effect(effect: P6Effect, io: P6Io): void {
  const synth = synthOrNull();
  switch (effect.type) {
    case "fxSelect":
      synth?.setFx(effect.effect, effect.x, effect.y);
      return;
    case "punchFx":
      synth?.enable();
      synth?.setPunchFx(effect.punches);
      return;
    case "fxSolo":
      synth?.setSolo(effect.groups);
      return;
    case "outputComp":
      synth?.setOutputCompressor(effect.drive, effect.speed);
      return;
    case "sidechain":
      synth?.setSidechain({
        source: effect.source,
        dest: effect.dest,
        length: effect.length,
        shape: effect.shape,
      });
      return;
    case "sampleMode":
      // The SAMPLE lamp follows the panel mode (Ep133Unit).
      return;
    case "sampleStart":
      void samplerFor()
        .start({ source: effect.source, inputLevel: effect.level, threshold: effect.threshold })
        .catch((e) => io.status(errorStatus(e), effect.source, "Err"));
      return;
    case "sampleCancel":
      void samplerFor().cancel();
      return;
    case "sampleStop": {
      const label = effect.label;
      void samplerFor()
        .stop()
        .then((buffer) => {
          if (!buffer) {
            io.status("sampleEmpty", undefined, "---");
            return;
          }
          synth?.setLocalPadBuffer(label, buffer);
          slices.delete(label);
          sources.delete(label);
          takes.add(label);
          io.status("sampleSaved", label, label);
        });
      return;
    }
    case "tempoMatch": {
      if (effect.action === "start") {
        tempoSampler ??= makeSampler();
        void tempoSampler
          .start({ source: "mic", inputLevel: 50, threshold: 0 })
          .catch((e) => io.status(errorStatus(e), "mic", "Err"));
        return;
      }
      const ts = tempoSampler;
      if (!ts?.recording) return;
      const { data, sampleRate } = ts.captured();
      void ts.cancel();
      const bpm = estimateBpm(data, sampleRate);
      if (bpm === null) {
        io.status("tempoMatchFailed", undefined, "---");
        return;
      }
      const stored = Math.max(40, Math.min(240, bpm));
      io.setBpm(stored);
      io.status("tempoMatched", String(stored), String(stored));
      return;
    }
    case "chop": {
      const buffer = freezeSource(effect.source);
      if (!buffer) {
        io.status("chopNoSample", effect.source, "---");
        return;
      }
      const points = chopPoints(buffer.getChannelData(0), buffer.sampleRate, effect.slices, effect.mode);
      fillGroup(
        effect.source,
        effect.group,
        points.map((p) => p * 1000),
      );
      return;
    }
    case "chopLive": {
      const buffer = freezeSource(effect.source);
      if (!buffer?.duration) {
        io.status("chopNoSample", effect.source, "---");
        return;
      }
      const cuts = [...effect.cuts].sort((a, b) => a.ms - b.ms);
      cuts.forEach((cut, i) => {
        const start = Math.min(999, (cut.ms / 1000 / buffer.duration) * 1000);
        const next = cuts[i + 1];
        const end = next ? Math.min(1000, (next.ms / 1000 / buffer.duration) * 1000) : 1000;
        cutSlice(`${effect.group}${cut.pad}`, {
          source: effect.source,
          start,
          end: Math.max(start + 1, end),
        });
      });
      return;
    }
    case "chopAdjust": {
      const slice = slices.get(effect.label);
      if (!slice) {
        io.status("chopNoSample", effect.label, "---");
        return;
      }
      const next =
        effect.edge === "start"
          ? { ...slice, start: Math.min(effect.value, slice.end - 1) }
          : { ...slice, end: Math.max(effect.value, slice.start + 1) };
      cutSlice(effect.label, next);
      return;
    }
  }
}

function fillGroup(source: string, group: GroupId, startsPermille: number[]): void {
  startsPermille.forEach((start, i) => {
    const pad = CHOP_PAD_ORDER[i];
    if (!pad) return;
    const end = startsPermille[i + 1] ?? 1000;
    cutSlice(`${group}${pad}`, { source, start, end });
  });
}
