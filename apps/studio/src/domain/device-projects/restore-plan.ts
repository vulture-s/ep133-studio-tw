/**
 * Partial restore — PLANNING AND DRY-RUN ONLY.
 *
 * This module never talks to a device. `planRestore` is a pure function from
 * (backup, device snapshot, requested items) to an ordered step list;
 * `dryRunRestore` replays that plan against an in-memory copy supplied by a
 * read-only `DryRunSource`. There is intentionally no write method anywhere
 * in this file. Design: docs/zh-TW/PARTIAL-RESTORE-DESIGN.md.
 */

import { decodePattern, type GroupId } from "./project";
import { readTar, writeTar } from "./tar";

export type RestoreItem =
  | {
      kind: "pattern";
      sourceProject: number;
      group: GroupId;
      index: number;
      targetProject: number;
      targetIndex: number;
    }
  | { kind: "sample"; slot: number; targetSlot: number };

export interface BackupContents {
  /** Project TAR bytes by project number 1–9. */
  projects: Map<number, Uint8Array>;
  /** Sample WAV bytes by slot 1–999. */
  samples: Map<number, Uint8Array>;
}

/** What the device currently holds, as read (never written) by the caller. */
export interface DeviceSnapshot {
  occupiedSampleSlots: ReadonlySet<number>;
  /** Current project TARs by number; a missing entry means "not read". */
  projects: ReadonlyMap<number, Uint8Array>;
}

export type StepAction = "checkpoint-read" | "compose" | "write" | "readback-verify" | "rollback-on-failure";

export interface PlanStep {
  order: number;
  item: number;
  action: StepAction;
  /** Device path the step touches, e.g. `/projects/P03.tar` or `/sounds/042`. */
  target: string;
  detail: string;
}

export interface BlockedItem {
  item: number;
  reason: string;
}

export interface RestorePlan {
  steps: PlanStep[];
  blocked: BlockedItem[];
  warnings: string[];
  /** Every device path that a real restore would write (empty when everything is blocked). */
  writes: string[];
}

const pad2 = (n: number) => String(n).padStart(2, "0");
const pad3 = (n: number) => String(n).padStart(3, "0");

export function patternMemberName(group: GroupId, index: number): string {
  return `patterns/${group.toLowerCase()}${pad2(index)}`;
}

function memberMap(tar: Uint8Array): Map<string, Uint8Array> {
  return new Map(
    readTar(tar)
      .members.filter((m) => m.type === "file")
      .map((m) => [m.name, m.data]),
  );
}

function isEmptyPattern(data: Uint8Array | undefined): boolean {
  return !data || data.length <= 4 || (data[2] ?? 0) === 0;
}

/** Adds (or fills an empty) pattern member, preserving every other member in order. */
export function composeProjectWithPattern(
  targetTar: Uint8Array,
  member: string,
  data: Uint8Array,
): Uint8Array {
  const { members } = readTar(targetTar);
  const out = members
    .filter((m) => m.name !== member)
    .map((m) => ({ name: m.name, data: m.data, directory: m.type === "directory" }));
  let insertAt = out.findIndex((m) => m.name.startsWith("patterns/") && !m.directory && m.name > member);
  if (insertAt < 0) {
    const lastPattern = out.map((m) => m.name.startsWith("patterns/")).lastIndexOf(true);
    insertAt = lastPattern >= 0 ? lastPattern + 1 : out.length;
  }
  out.splice(insertAt, 0, { name: member, data, directory: false });
  return writeTar(out);
}

export function planRestore(
  backup: BackupContents,
  device: DeviceSnapshot,
  items: RestoreItem[],
): RestorePlan {
  const steps: PlanStep[] = [];
  const blocked: BlockedItem[] = [];
  const warnings: string[] = [];
  const claimedSlots = new Set<number>();
  const claimedPatterns = new Set<string>();
  const add = (item: number, action: StepAction, target: string, detail: string) =>
    steps.push({ order: steps.length + 1, item, action, target, detail });

  for (const [item, it] of items.entries()) {
    if (it.kind === "sample") {
      const target = `/sounds/${pad3(it.targetSlot)}`;
      const wav = backup.samples.get(it.slot);
      if (!wav) {
        blocked.push({ item, reason: `Backup has no sample in slot ${it.slot}.` });
        continue;
      }
      if (!(it.targetSlot >= 1 && it.targetSlot <= 999)) {
        blocked.push({ item, reason: `Target slot ${it.targetSlot} is outside 1–999.` });
        continue;
      }
      if (device.occupiedSampleSlots.has(it.targetSlot) || claimedSlots.has(it.targetSlot)) {
        blocked.push({
          item,
          reason: `Target slot ${it.targetSlot} is not empty; restore only writes into empty slots.`,
        });
        continue;
      }
      claimedSlots.add(it.targetSlot);
      add(
        item,
        "checkpoint-read",
        target,
        `Read slot ${it.targetSlot} metadata and confirm it is still empty; save that listing.`,
      );
      add(
        item,
        "write",
        target,
        `Upload backup slot ${it.slot} (${wav.length} bytes WAV) into empty slot ${it.targetSlot}.`,
      );
      add(
        item,
        "readback-verify",
        target,
        `Read slot ${it.targetSlot} back and compare PCM byte for byte (and CRC-32).`,
      );
      add(
        item,
        "rollback-on-failure",
        target,
        `On mismatch or error: delete slot ${it.targetSlot} so it returns to empty.`,
      );
      continue;
    }

    const source = backup.projects.get(it.sourceProject);
    const projectPath = `/projects/P${pad2(it.targetProject)}.tar`;
    const member = patternMemberName(it.group, it.index);
    const targetMember = patternMemberName(it.group, it.targetIndex);
    if (!source) {
      blocked.push({ item, reason: `Backup has no project ${it.sourceProject}.` });
      continue;
    }
    const data = memberMap(source).get(member);
    if (!data || isEmptyPattern(data)) {
      blocked.push({ item, reason: `Project ${it.sourceProject} has no notes in ${member}.` });
      continue;
    }
    const decoded = decodePattern(it.group, it.index, member, data);
    if (data[0] !== 0) {
      blocked.push({
        item,
        reason: `${member} header byte 0 is ${data[0]}; writing it is known to wedge the device.`,
      });
      continue;
    }
    if (decoded.unparsed.length)
      warnings.push(
        `${member}: ${decoded.unparsed.length} record(s) of unknown type would be copied verbatim.`,
      );
    if (!(it.targetProject >= 1 && it.targetProject <= 9)) {
      blocked.push({ item, reason: `Target project ${it.targetProject} is outside 1–9.` });
      continue;
    }
    if (!(it.targetIndex >= 1 && it.targetIndex <= 99)) {
      blocked.push({ item, reason: `Target pattern ${it.targetIndex} is outside 1–99.` });
      continue;
    }
    const current = device.projects.get(it.targetProject);
    if (!current) {
      blocked.push({ item, reason: `Project ${it.targetProject} has not been read from the device.` });
      continue;
    }
    const key = `${it.targetProject}:${targetMember}`;
    if (!isEmptyPattern(memberMap(current).get(targetMember)) || claimedPatterns.has(key)) {
      blocked.push({
        item,
        reason: `Project ${it.targetProject} ${targetMember} already holds notes; restore only writes into empty patterns.`,
      });
      continue;
    }
    claimedPatterns.add(key);
    warnings.push(
      `${member} → P${pad2(it.targetProject)} ${targetMember}: notes play the TARGET project's group ${it.group} pads; pad sounds are not restored by a pattern item.`,
    );
    add(
      item,
      "checkpoint-read",
      projectPath,
      `Read the whole project archive and save it as the rollback checkpoint.`,
    );
    add(
      item,
      "compose",
      projectPath,
      `Add ${targetMember} (${decoded.events.length} notes, ${decoded.automation.length} automation records); keep every other member unchanged; no scenes change.`,
    );
    add(
      item,
      "write",
      projectPath,
      `Write the composed archive (whole-project write; the FILE protocol has no per-member write).`,
    );
    add(
      item,
      "readback-verify",
      projectPath,
      `Read the archive back and compare byte for byte with what was written.`,
    );
    add(
      item,
      "rollback-on-failure",
      projectPath,
      `On mismatch or error: write the checkpoint back, read back and compare again.`,
    );
  }

  const writes = [...new Set(steps.filter((s) => s.action === "write").map((s) => s.target))];
  return { steps, blocked, warnings, writes };
}

/** Read-only view of a device used by the dry-run. Deliberately has no write method. */
export interface DryRunSource {
  listSampleSlots(): number[];
  readProject(number: number): Uint8Array | null;
}

export interface DryRunResult {
  plan: RestorePlan;
  /** Simulated device paths after the plan, with byte counts before/after. */
  simulated: { target: string; beforeBytes: number; afterBytes: number; verified: boolean }[];
  /** Always false: nothing was written to any device. */
  wroteToDevice: false;
}

/**
 * Executes the plan against an in-memory copy of what `source` returns.
 * The copy is discarded afterwards; `source` is only ever read.
 */
export function dryRunRestore(
  backup: BackupContents,
  source: DryRunSource,
  items: RestoreItem[],
): DryRunResult {
  const projects = new Map<number, Uint8Array>();
  for (const it of items) {
    if (it.kind === "pattern" && !projects.has(it.targetProject)) {
      const tar = source.readProject(it.targetProject);
      if (tar) projects.set(it.targetProject, tar.slice());
    }
  }
  const plan = planRestore(
    backup,
    { occupiedSampleSlots: new Set(source.listSampleSlots()), projects },
    items,
  );
  const blockedItems = new Set(plan.blocked.map((b) => b.item));
  const virtual = new Map<string, Uint8Array>();
  const before = new Map<string, number>();
  items.forEach((it, item) => {
    if (blockedItems.has(item)) return;
    if (it.kind === "sample") {
      const target = `/sounds/${pad3(it.targetSlot)}`;
      before.set(target, 0);
      virtual.set(target, (backup.samples.get(it.slot) as Uint8Array).slice());
      return;
    }
    const target = `/projects/P${pad2(it.targetProject)}.tar`;
    const current = virtual.get(target) ?? (projects.get(it.targetProject) as Uint8Array);
    if (!before.has(target)) before.set(target, current.length);
    const data = memberMap(backup.projects.get(it.sourceProject) as Uint8Array).get(
      patternMemberName(it.group, it.index),
    );
    virtual.set(
      target,
      composeProjectWithPattern(current, patternMemberName(it.group, it.targetIndex), data as Uint8Array),
    );
  });
  const simulated = [...virtual].map(([target, data]) => {
    const readback = data.slice();
    const verified = readback.length === data.length && readback.every((b, i) => b === data[i]);
    return { target, beforeBytes: before.get(target) ?? 0, afterBytes: data.length, verified };
  });
  return { plan, simulated, wroteToDevice: false };
}
