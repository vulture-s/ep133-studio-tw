/**
 * Opens a backup offline and lists its projects + sample WAVs.
 *
 * Accepted inputs (all read-only, nothing is sent to a device):
 * - Studio backup ZIP (`<root>/manifest.json`, `projects/*.tar`, `sounds/NNN.wav`)
 * - TE official `.pak` / `.ppak` (ZIP with `/meta.json`, `/projects/PNN.tar`,
 *   `/sounds/NNN name.wav`) — see ep-series-sysex `docs/pak-container.md`
 * - a single project `.tar`
 */

import { unzipSync } from "fflate";
import { type DecodedProject, decodeProject } from "./project";

export type ArchiveKind = "studio-backup" | "official-pak" | "zip" | "project-tar";

export interface ArchiveProject {
  /** Project number 1–9 when it can be determined, else null. */
  number: number | null;
  label: string;
  file: string;
  bytes: Uint8Array;
  project: DecodedProject;
}

export interface OpenedArchive {
  kind: ArchiveKind;
  projects: ArchiveProject[];
  /** Sample WAV bytes by slot 1–999. */
  samples: Map<number, { name: string; data: Uint8Array }>;
  issues: string[];
}

function basename(path: string): string {
  return path.split("/").pop() ?? path;
}

function isZip(bytes: Uint8Array): boolean {
  return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
}

function projectNumberFrom(...candidates: (string | number | undefined | null)[]): number | null {
  for (const candidate of candidates) {
    if (candidate === undefined || candidate === null) continue;
    const text = String(candidate);
    const match = /^(?:p|project[-_ ]?)?0*([1-9])(?:\.tar)?$/i.exec(basename(text));
    if (match) return Number(match[1]);
  }
  return null;
}

interface ManifestProject {
  id?: number;
  name?: string;
  file?: string;
}

export function openArchive(bytes: Uint8Array, fileName = "archive"): OpenedArchive {
  const issues: string[] = [];
  const samples = new Map<number, { name: string; data: Uint8Array }>();
  if (!isZip(bytes)) {
    const project = decodeProject(bytes);
    return {
      kind: "project-tar",
      projects: [
        {
          number: projectNumberFrom(fileName),
          label: basename(fileName),
          file: basename(fileName),
          bytes,
          project,
        },
      ],
      samples,
      issues,
    };
  }

  const entries = unzipSync(bytes);
  const names = Object.keys(entries);
  const strip = (name: string) => name.replace(/^\/+/, "");
  const hasMeta = names.some((n) => strip(n) === "meta.json");
  const manifestName = names.find((n) => basename(n) === "manifest.json");
  const kind: ArchiveKind = hasMeta ? "official-pak" : manifestName ? "studio-backup" : "zip";

  let manifestProjects: ManifestProject[] = [];
  if (manifestName) {
    try {
      const manifest = JSON.parse(new TextDecoder().decode(entries[manifestName])) as {
        projects?: ManifestProject[];
        complete?: boolean;
      };
      manifestProjects = manifest.projects ?? [];
      if (manifest.complete === false) issues.push("manifest.json marks this backup as incomplete.");
    } catch {
      issues.push("manifest.json could not be parsed.");
    }
  }

  const projects: ArchiveProject[] = [];
  for (const name of names.sort()) {
    const path = strip(name);
    const data = entries[name];
    if (!data) continue;
    if (/(^|\/)projects\/[^/]+\.tar$/i.test(path)) {
      const file = basename(path);
      const entry = manifestProjects.find((p) => p.file === file);
      const number = projectNumberFrom(entry?.name, file);
      projects.push({
        number,
        label: number ? `P${String(number).padStart(2, "0")}` : entry?.name || file,
        file,
        bytes: data,
        project: decodeProject(data),
      });
    } else if (/(^|\/)sounds\/[^/]+\.wav$/i.test(path)) {
      const file = basename(path);
      const match = /^(\d{1,3})/.exec(file);
      const slot = match ? Number(match[1]) : Number.NaN;
      if (!(slot >= 1 && slot <= 999)) {
        issues.push(`Sample "${file}" has no slot number prefix; skipped.`);
        continue;
      }
      if (samples.has(slot)) issues.push(`Slot ${slot} appears more than once; using the first copy.`);
      else samples.set(slot, { name: file.replace(/^\d{1,3}\s*/, "").replace(/\.wav$/i, ""), data });
    }
  }
  projects.sort((a, b) => (a.number ?? 99) - (b.number ?? 99) || a.file.localeCompare(b.file));
  if (projects.length === 0) issues.push("No project TAR found in this archive.");
  return { kind, projects, samples, issues };
}
