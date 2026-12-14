/**
 * Fader automation (manual §9.4, §9.6): per pattern, per group, per fader parameter, a lane
 * of step → value (0–100).
 *
 * Studio's pattern model (`PatternModel` / pattern text) has no place for automation, and the
 * pattern text is what goes to the server / a unit. So automation lives in this side
 * structure, saved in the browser's localStorage under the pattern's name (近似: it is not in
 * the pattern text, not in a project file and never sent to a unit; an unsaved draft keeps
 * its own lane set).
 *
 * Playback (近似): a lane holds its last value until the next point — the value at a step is
 * the latest point at or before it; before the first point it wraps to the lane's last
 * point (the pattern loops).
 */
import type { GroupId } from "@ep133/core/device";
import { STORAGE_PREFIX } from "@/domain/storage";

/** step → value */
export type AutomationLane = Readonly<Record<number, number>>;
/** param index → lane */
export type GroupAutomation = Readonly<Partial<Record<number, AutomationLane>>>;
export type PatternAutomation = Readonly<Partial<Record<GroupId, GroupAutomation>>>;

export const EMPTY_AUTOMATION: PatternAutomation = {};

const laneSteps = (lane: AutomationLane | undefined): number[] =>
  lane
    ? Object.keys(lane)
        .map(Number)
        .sort((a, b) => a - b)
    : [];

export function setPoint(
  a: PatternAutomation,
  group: GroupId,
  param: number,
  step: number,
  value: number,
): PatternAutomation {
  const g = a[group] ?? {};
  const lane = { ...(g[param] ?? {}), [step]: value };
  return { ...a, [group]: { ...g, [param]: lane } };
}

/** Drops whole lanes of a group ("all" = every parameter). */
export function clearLanes(
  a: PatternAutomation,
  group: GroupId,
  params: readonly number[] | "all",
): PatternAutomation {
  const g = a[group];
  if (!g) return a;
  if (params === "all") {
    const { [group]: _dropped, ...rest } = a;
    return rest;
  }
  const next: Partial<Record<number, AutomationLane>> = { ...g };
  for (const p of params) delete next[p];
  return { ...a, [group]: next };
}

/** Removes the points at one step (live erase while playing, §9.6). */
export function clearStepPoints(
  a: PatternAutomation,
  group: GroupId,
  params: readonly number[] | "all",
  step: number,
): PatternAutomation {
  const g = a[group];
  if (!g) return a;
  const next: Partial<Record<number, AutomationLane>> = { ...g };
  let changed = false;
  for (const key of Object.keys(g)) {
    const p = Number(key);
    if (params !== "all" && !params.includes(p)) continue;
    const lane = g[p];
    if (!lane || lane[step] === undefined) continue;
    const { [step]: _gone, ...rest } = lane;
    next[p] = rest;
    changed = true;
  }
  return changed ? { ...a, [group]: next } : a;
}

/** Parameters of a group that have at least one point (the ones that blink when FADER is held). */
export function automatedParams(a: PatternAutomation, group: GroupId): number[] {
  const g = a[group];
  if (!g) return [];
  return Object.keys(g)
    .map(Number)
    .filter((p) => laneSteps(g[p]).length > 0)
    .sort((x, y) => x - y);
}

export function laneValueAt(lane: AutomationLane | undefined, step: number): number | undefined {
  const steps = laneSteps(lane);
  if (!lane || steps.length === 0) return undefined;
  let best: number | undefined;
  for (const s of steps) if (s <= step) best = s;
  const key = best ?? steps[steps.length - 1];
  return key === undefined ? undefined : lane[key];
}

/** The group's fader values at `step` while playing: automated lanes override `base`. */
export function valuesAt(
  base: readonly number[],
  a: PatternAutomation,
  group: GroupId,
  step: number,
): readonly number[] {
  const g = a[group];
  if (!g) return base;
  let out: number[] | null = null;
  for (const p of automatedParams(a, group)) {
    const v = laneValueAt(g[p], step);
    if (v === undefined || v === base[p]) continue;
    out ??= [...base];
    out[p] = v;
  }
  return out ?? base;
}

// ─── Persistence (localStorage, per pattern name) ───────────────────────────────────────

const STORAGE_KEY = `${STORAGE_PREFIX}faderAutomation`;
/** The unsaved draft (empty pattern name). */
export const DRAFT_KEY = "__draft__";

type Stored = Record<string, PatternAutomation>;

function readAll(): Stored {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Stored) : {};
  } catch {
    return {};
  }
}

export const patternKey = (name: string | null | undefined) => (name ? name : DRAFT_KEY);

export function loadAutomation(name: string | null | undefined): PatternAutomation {
  return readAll()[patternKey(name)] ?? EMPTY_AUTOMATION;
}

export function saveAutomation(name: string | null | undefined, a: PatternAutomation): void {
  if (typeof window === "undefined") return;
  const all = readAll();
  const key = patternKey(name);
  if (Object.keys(a).length === 0) delete all[key];
  else all[key] = a;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Storage blocked: automation still works for this session.
  }
}
