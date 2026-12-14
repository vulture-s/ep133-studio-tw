/**
 * Reader / writer for the EP project TAR dialect.
 *
 * Format reference: kmorrill/ep-series-sysex `docs/project-format.md` (MIT) —
 * device archives are tar-like but not ustar: uid/gid/mtime/magic are
 * null-filled, size and checksum are unpadded octal, directories use
 * typeflag '5'. Pure functions, no device I/O.
 */

const BLOCK = 512;

export interface TarMember {
  name: string;
  type: "file" | "directory" | "other";
  data: Uint8Array;
}

export interface TarReadResult {
  members: TarMember[];
  /** Human-readable problems found while reading (bad checksum, truncation…). */
  issues: string[];
}

function readOctal(bytes: Uint8Array, start: number, length: number): number | null {
  let text = "";
  for (let i = start; i < start + length; i++) {
    const c = bytes[i] ?? 0;
    if (c === 0 || c === 0x20) {
      if (text) break;
      continue;
    }
    if (c < 0x30 || c > 0x37) return null;
    text += String.fromCharCode(c);
  }
  return text ? Number.parseInt(text, 8) : 0;
}

function readName(header: Uint8Array): string {
  let end = 0;
  while (end < 100 && header[end] !== 0) end++;
  return new TextDecoder().decode(header.subarray(0, end));
}

function isZeroBlock(block: Uint8Array): boolean {
  for (const b of block) if (b !== 0) return false;
  return true;
}

function headerChecksum(header: Uint8Array): number {
  let sum = 0;
  for (let i = 0; i < BLOCK; i++) sum += i >= 148 && i < 156 ? 0x20 : (header[i] ?? 0);
  return sum;
}

export function readTar(bytes: Uint8Array): TarReadResult {
  const members: TarMember[] = [];
  const issues: string[] = [];
  let offset = 0;
  while (offset + BLOCK <= bytes.length) {
    const header = bytes.subarray(offset, offset + BLOCK);
    if (isZeroBlock(header)) break;
    const name = readName(header);
    const size = readOctal(header, 124, 12);
    if (size === null) {
      issues.push(`Unreadable size field for member "${name}" at byte ${offset}.`);
      break;
    }
    const stored = readOctal(header, 148, 8);
    if (stored !== null && stored !== headerChecksum(header)) {
      issues.push(`Header checksum mismatch for member "${name}".`);
    }
    const flag = header[156] ?? 0;
    const type =
      flag === 0x35 || name.endsWith("/") ? "directory" : flag === 0x30 || flag === 0 ? "file" : "other";
    const dataStart = offset + BLOCK;
    const dataEnd = dataStart + (type === "directory" ? 0 : size);
    if (dataEnd > bytes.length) {
      issues.push(`Member "${name}" is truncated (${size} bytes declared).`);
      members.push({ name, type, data: bytes.slice(dataStart) });
      break;
    }
    members.push({ name: name.replace(/^\.?\//, ""), type, data: bytes.slice(dataStart, dataEnd) });
    offset = dataStart + Math.ceil((dataEnd - dataStart) / BLOCK) * BLOCK;
  }
  return { members, issues };
}

function buildHeader(name: string, size: number, directory: boolean): Uint8Array {
  const header = new Uint8Array(BLOCK);
  const raw = new TextEncoder().encode(name);
  if (raw.length > 100) throw new Error(`TAR member name is too long: ${name}`);
  header.set(raw, 0);
  header.set(new TextEncoder().encode(`${(directory ? 0o755 : 0o644).toString(8).padStart(7, "0")}\0`), 100);
  if (size > 0) header.set(new TextEncoder().encode(size.toString(8)), 124);
  header.fill(0x20, 148, 156);
  header[156] = directory ? 0x35 : 0x30;
  let sum = 0;
  for (const b of header) sum += b;
  const text = new TextEncoder().encode(sum.toString(8));
  header.set(text, 148);
  header[148 + text.length] = 0;
  return header;
}

/** Writes the stripped device dialect (used for fixtures and tests only). */
export function writeTar(
  members: { name: string; data?: Uint8Array; directory?: boolean }[],
): Uint8Array<ArrayBuffer> {
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (const m of members) {
    const data = m.directory ? new Uint8Array(0) : (m.data ?? new Uint8Array(0));
    const header = buildHeader(m.name, data.length, !!m.directory);
    const padded = new Uint8Array(Math.ceil(data.length / BLOCK) * BLOCK);
    padded.set(data);
    chunks.push(header, padded);
    total += header.length + padded.length;
  }
  const out = new Uint8Array(total + 1024);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}
