/**
 * Flattens a pattern or a scene into absolute-tick hits, shared by the MIDI
 * exporter and the offline renderer.
 */

import { type DecodedProject, findPattern, GROUPS, type GroupId, PPQN } from "./project";

export type Selection =
  | { kind: "pattern"; group: GroupId; index: number }
  | { kind: "scene"; number: number };

export interface Hit {
  group: GroupId;
  pad: number;
  tick: number;
  note: number;
  velocity: number;
  duration: number;
}

export interface Timeline {
  bpm: number;
  bpmAssumed: boolean;
  timeSignature: [number, number];
  lengthTicks: number;
  /** Groups taking part, in A–D order (a group may have zero hits). */
  groups: GroupId[];
  hits: Hit[];
  warnings: string[];
}

export const DEFAULT_BPM = 120;

/** One bar in sequencer ticks for a time signature (96 PPQN quarter notes). */
export function ticksPerBar([num, den]: [number, number]): number {
  return Math.round((num * PPQN * 4) / (den || 4));
}

export function selectionLabel(selection: Selection): string {
  return selection.kind === "pattern"
    ? `${selection.group}${String(selection.index).padStart(2, "0")}`
    : `scene-${String(selection.number).padStart(2, "0")}`;
}

export function buildTimeline(project: DecodedProject, selection: Selection): Timeline {
  const warnings: string[] = [];
  const bpm = project.bpm ?? DEFAULT_BPM;
  if (project.bpm === null) warnings.push(`BPM not found in the archive; assumed ${DEFAULT_BPM}.`);

  let parts: { group: GroupId; index: number }[];
  let timeSignature: [number, number] = [4, 4];
  if (selection.kind === "pattern") {
    parts = [{ group: selection.group, index: selection.index }];
    const owner = project.scenes.find((s) => s.patterns[GROUPS.indexOf(selection.group)] === selection.index);
    if (owner) timeSignature = owner.timeSignature;
  } else {
    const scene = project.scenes.find((s) => s.number === selection.number);
    if (!scene) throw new Error(`Scene ${selection.number} does not exist.`);
    timeSignature = scene.timeSignature;
    parts = GROUPS.flatMap((group, i) => {
      const index = scene.patterns[i] ?? 0;
      return index > 0 ? [{ group, index }] : [];
    });
  }

  const bar = ticksPerBar(timeSignature);
  const resolved = parts.flatMap((part) => {
    const pattern = findPattern(project, part.group, part.index);
    if (!pattern) {
      warnings.push(`Pattern ${part.group}${String(part.index).padStart(2, "0")} is referenced but missing.`);
      return [];
    }
    return [{ pattern, ticks: Math.max(1, pattern.bars) * bar }];
  });
  const lengthTicks = Math.max(bar, ...resolved.map((r) => r.ticks));
  const hits: Hit[] = [];
  for (const { pattern, ticks } of resolved) {
    // Shorter patterns loop inside a longer scene, as on the device.
    for (let offset = 0; offset < lengthTicks; offset += ticks) {
      for (const e of pattern.events) {
        if (e.tick >= ticks) continue;
        const tick = offset + e.tick;
        if (tick >= lengthTicks) continue;
        hits.push({
          group: pattern.group,
          pad: e.pad,
          tick,
          note: e.note,
          velocity: Math.min(127, Math.max(1, e.velocity)),
          duration: Math.max(1, e.duration),
        });
      }
    }
    if (pattern.automation.length) {
      warnings.push(
        `${pattern.group}${String(pattern.index).padStart(2, "0")}: ${pattern.automation.length} fader automation records are not applied.`,
      );
    }
  }
  hits.sort((a, b) => a.tick - b.tick || GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || a.pad - b.pad);
  return {
    bpm,
    bpmAssumed: project.bpm === null,
    timeSignature,
    lengthTicks,
    groups: resolved.map((r) => r.pattern.group),
    hits,
    warnings,
  };
}
