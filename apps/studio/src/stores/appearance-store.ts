import { create } from "zustand";
import { STORAGE_PREFIX } from "@/domain/storage";

/** What the user picked. "system" follows prefers-color-scheme live. */
export type ThemePreference = "light" | "dark" | "system";
/** What is actually painted (written to <html data-theme>). */
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = `${STORAGE_PREFIX}theme`;
export const ZOOM_STORAGE_KEY = `${STORAGE_PREFIX}zoom`;

export const ZOOM_MIN = 0.9;
export const ZOOM_MAX = 1.6;
export const ZOOM_STEP = 0.1;
export const ZOOM_DEFAULT = 1;

const DARK_QUERY = "(prefers-color-scheme: dark)";

/** Small bridge exposed by the Electron preload (desktop/preload.cjs). Absent in the browser. */
export interface StudioDesktopBridge {
  setZoomFactor: (factor: number) => void;
  onZoomCommand: (handler: (command: "in" | "out" | "reset") => void) => () => void;
}

declare global {
  interface Window {
    studioDesktop?: StudioDesktopBridge;
  }
}

function desktopBridge(): StudioDesktopBridge | undefined {
  if (typeof window === "undefined") return undefined;
  return window.studioDesktop;
}

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

/** Clamps to [ZOOM_MIN, ZOOM_MAX] and snaps to the 10% grid. Non-finite input → default. */
export function clampZoom(value: number): number {
  if (!Number.isFinite(value)) return ZOOM_DEFAULT;
  const snapped = Math.round(value / ZOOM_STEP) * ZOOM_STEP;
  const clamped = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, snapped));
  return Math.round(clamped * 100) / 100;
}

function readStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage restrictions.
  }
}

export function readThemePreference(): ThemePreference {
  const saved = readStorage(THEME_STORAGE_KEY);
  return isThemePreference(saved) ? saved : "system";
}

export function readZoom(): number {
  const saved = readStorage(ZOOM_STORAGE_KEY);
  if (saved === null) return ZOOM_DEFAULT;
  return clampZoom(Number.parseFloat(saved));
}

function systemPrefersDark(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia(DARK_QUERY).matches;
}

export function resolveTheme(preference: ThemePreference, prefersDark = systemPrefersDark()): ResolvedTheme {
  if (preference === "system") return prefersDark ? "dark" : "light";
  return preference;
}

export function applyResolvedTheme(theme: ResolvedTheme): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
}

/**
 * Desktop: real browser zoom via Electron (everything, incl. viewport units, scales together).
 * Web: CSS zoom on <html>; index.css divides the shell's 100dvh by --app-zoom so it still fits.
 */
export function applyZoom(zoom: number): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const bridge = desktopBridge();
  if (bridge) {
    root.style.removeProperty("zoom");
    root.style.removeProperty("--app-zoom");
    bridge.setZoomFactor(zoom);
    return;
  }
  if (zoom === ZOOM_DEFAULT) {
    root.style.removeProperty("zoom");
    root.style.removeProperty("--app-zoom");
  } else {
    root.style.setProperty("zoom", String(zoom));
    root.style.setProperty("--app-zoom", String(zoom));
  }
}

interface AppearanceStore {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  zoom: number;
  setTheme: (theme: ThemePreference) => void;
  /** Re-resolves "system" (called when prefers-color-scheme changes). */
  syncSystemTheme: () => void;
  setZoom: (zoom: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
}

const initialTheme = readThemePreference();

export const useAppearanceStore = create<AppearanceStore>((set, get) => ({
  theme: initialTheme,
  resolvedTheme: resolveTheme(initialTheme),
  zoom: readZoom(),

  setTheme: (theme) => {
    writeStorage(THEME_STORAGE_KEY, theme);
    const resolvedTheme = resolveTheme(theme);
    applyResolvedTheme(resolvedTheme);
    set({ theme, resolvedTheme });
  },

  syncSystemTheme: () => {
    const { theme } = get();
    if (theme !== "system") return;
    const resolvedTheme = resolveTheme(theme);
    applyResolvedTheme(resolvedTheme);
    set({ resolvedTheme });
  },

  setZoom: (zoom) => {
    const next = clampZoom(zoom);
    writeStorage(ZOOM_STORAGE_KEY, String(next));
    applyZoom(next);
    set({ zoom: next });
  },

  zoomIn: () => get().setZoom(get().zoom + ZOOM_STEP),
  zoomOut: () => get().setZoom(get().zoom - ZOOM_STEP),
  resetZoom: () => get().setZoom(ZOOM_DEFAULT),
}));

/** Ctrl/⌘ + (= or +), − and 0. Returns true when the event was a zoom shortcut. */
export function handleZoomShortcut(event: KeyboardEvent): boolean {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return false;
  const store = useAppearanceStore.getState();
  switch (event.key) {
    case "=":
    case "+":
      store.zoomIn();
      break;
    case "-":
    case "_":
      store.zoomOut();
      break;
    case "0":
      store.resetZoom();
      break;
    default:
      return false;
  }
  event.preventDefault();
  return true;
}

/**
 * Applies the stored theme/zoom and wires the live listeners. Call once at startup,
 * before the first render, so the first paint already has the right theme.
 * Returns a disposer (used by tests).
 */
export function initAppearance(): () => void {
  const state = useAppearanceStore.getState();
  applyResolvedTheme(resolveTheme(state.theme));
  useAppearanceStore.setState({ resolvedTheme: resolveTheme(state.theme) });
  applyZoom(state.zoom);

  const disposers: Array<() => void> = [];

  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    const mql = window.matchMedia(DARK_QUERY);
    const onChange = () => useAppearanceStore.getState().syncSystemTheme();
    mql.addEventListener("change", onChange);
    disposers.push(() => mql.removeEventListener("change", onChange));
  }

  const bridge = desktopBridge();
  if (bridge) {
    // Desktop: the app menu owns the accelerators (so they never fight Chromium's
    // built-in zoom) and forwards them here; this store stays the single source of truth.
    disposers.push(
      bridge.onZoomCommand((command) => {
        const store = useAppearanceStore.getState();
        if (command === "in") store.zoomIn();
        else if (command === "out") store.zoomOut();
        else store.resetZoom();
      }),
    );
  } else if (typeof window !== "undefined") {
    const onKeyDown = (event: KeyboardEvent) => {
      handleZoomShortcut(event);
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    disposers.push(() => window.removeEventListener("keydown", onKeyDown, { capture: true }));
  }

  return () => {
    for (const dispose of disposers) dispose();
  };
}
