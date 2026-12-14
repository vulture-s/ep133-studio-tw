import { create } from "zustand";
import { STORAGE_PREFIX } from "@/domain/storage";

/** Width (px) of the beat view's EP-133 column, including the card border and padding. */
export const UNIT_COLUMN_MIN = 320;
export const UNIT_COLUMN_DEFAULT = 348;
/** Absolute ceiling, independent of the window size. */
export const UNIT_COLUMN_ABS_MAX = 1200;
/** The step editor column must keep at least this much width to stay usable. */
export const EDITOR_MIN_WIDTH = 520;
/** Gap between the two beat columns (Tailwind gap-3). */
export const COLUMN_GAP = 12;
export const UNIT_COLUMN_STEP = 16;
export const UNIT_COLUMN_STEP_LARGE = 64;

export const UNIT_COLUMN_STORAGE_KEY = `${STORAGE_PREFIX}panelSize.beatUnitWidth`;

/** Largest column width that still leaves the step editor usable inside a row of `rowWidth` px. */
export function maxUnitColumnWidth(rowWidth: number): number {
  if (!Number.isFinite(rowWidth) || rowWidth <= 0) return UNIT_COLUMN_ABS_MAX;
  const room = Math.floor(rowWidth - EDITOR_MIN_WIDTH - COLUMN_GAP);
  return Math.max(UNIT_COLUMN_MIN, Math.min(UNIT_COLUMN_ABS_MAX, room));
}

export function clampUnitColumnWidth(width: number, max: number = UNIT_COLUMN_ABS_MAX): number {
  if (!Number.isFinite(width)) return UNIT_COLUMN_DEFAULT;
  const upper = Math.max(UNIT_COLUMN_MIN, Math.min(UNIT_COLUMN_ABS_MAX, max));
  return Math.round(Math.min(upper, Math.max(UNIT_COLUMN_MIN, width)));
}

function loadWidth(): number {
  if (typeof window === "undefined") return UNIT_COLUMN_DEFAULT;
  try {
    const raw = window.localStorage.getItem(UNIT_COLUMN_STORAGE_KEY);
    if (raw == null) return UNIT_COLUMN_DEFAULT;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? clampUnitColumnWidth(parsed) : UNIT_COLUMN_DEFAULT;
  } catch {
    return UNIT_COLUMN_DEFAULT;
  }
}

function saveWidth(width: number | null): void {
  if (typeof window === "undefined") return;
  try {
    if (width == null) window.localStorage.removeItem(UNIT_COLUMN_STORAGE_KEY);
    else window.localStorage.setItem(UNIT_COLUMN_STORAGE_KEY, String(width));
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

interface PanelSizeStore {
  unitColumnWidth: number;
  /** Session-only: the EP-133 card fills the beat view. Never persisted. */
  performanceMode: boolean;
  setUnitColumnWidth: (width: number) => void;
  resetUnitColumnWidth: () => void;
  setPerformanceMode: (on: boolean) => void;
  togglePerformanceMode: () => void;
  /** Re-read persisted width (used by tests after clearing storage). */
  reload: () => void;
}

export const usePanelSizeStore = create<PanelSizeStore>((set) => ({
  unitColumnWidth: loadWidth(),
  performanceMode: false,
  setUnitColumnWidth: (width) => {
    const next = clampUnitColumnWidth(width);
    saveWidth(next);
    set({ unitColumnWidth: next });
  },
  resetUnitColumnWidth: () => {
    saveWidth(null);
    set({ unitColumnWidth: UNIT_COLUMN_DEFAULT });
  },
  setPerformanceMode: (on) => set({ performanceMode: on }),
  togglePerformanceMode: () => set((s) => ({ performanceMode: !s.performanceMode })),
  reload: () => set({ unitColumnWidth: loadWidth(), performanceMode: false }),
}));
