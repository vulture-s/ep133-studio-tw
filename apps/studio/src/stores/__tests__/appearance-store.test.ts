import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clampZoom,
  handleZoomShortcut,
  initAppearance,
  readThemePreference,
  readZoom,
  THEME_STORAGE_KEY,
  useAppearanceStore,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STORAGE_KEY,
} from "@/stores/appearance-store";

type Listener = () => void;

/** Controllable prefers-color-scheme stub. */
function installMatchMedia(initialDark: boolean) {
  let dark = initialDark;
  const listeners = new Set<Listener>();
  const mql = {
    get matches() {
      return dark;
    },
    media: "(prefers-color-scheme: dark)",
    addEventListener: (_: string, fn: Listener) => listeners.add(fn),
    removeEventListener: (_: string, fn: Listener) => listeners.delete(fn),
  };
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => mql),
  );
  return {
    setDark(next: boolean) {
      dark = next;
      for (const fn of listeners) fn();
    },
    listenerCount: () => listeners.size,
  };
}

function key(init: KeyboardEventInit): KeyboardEvent {
  return new KeyboardEvent("keydown", { cancelable: true, ...init });
}

let dispose: (() => void) | undefined;

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
  document.documentElement.style.removeProperty("zoom");
  document.documentElement.style.removeProperty("--app-zoom");
  useAppearanceStore.setState({ theme: "system", resolvedTheme: "light", zoom: 1 });
});

afterEach(() => {
  dispose?.();
  dispose = undefined;
  vi.unstubAllGlobals();
  delete (window as { studioDesktop?: unknown }).studioDesktop;
});

describe("theme preference", () => {
  it("defaults to system and ignores junk in storage", () => {
    expect(readThemePreference()).toBe("system");
    window.localStorage.setItem(THEME_STORAGE_KEY, "purple");
    expect(readThemePreference()).toBe("system");
    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");
    expect(readThemePreference()).toBe("dark");
  });

  it("setTheme persists under koii-studio.theme and writes <html data-theme>", () => {
    installMatchMedia(false);
    useAppearanceStore.getState().setTheme("dark");
    expect(window.localStorage.getItem("koii-studio.theme")).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");

    useAppearanceStore.getState().setTheme("light");
    expect(window.localStorage.getItem("koii-studio.theme")).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("initAppearance applies the stored preference before render", () => {
    installMatchMedia(false);
    useAppearanceStore.setState({ theme: "dark" });
    dispose = initAppearance();
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("system follows prefers-color-scheme live", () => {
    const media = installMatchMedia(false);
    dispose = initAppearance();
    expect(document.documentElement.dataset.theme).toBe("light");

    media.setDark(true);
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(useAppearanceStore.getState().resolvedTheme).toBe("dark");

    media.setDark(false);
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("an explicit choice is not overridden by system changes", () => {
    const media = installMatchMedia(false);
    dispose = initAppearance();
    useAppearanceStore.getState().setTheme("light");
    media.setDark(true);
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("dispose removes the media listener", () => {
    const media = installMatchMedia(false);
    dispose = initAppearance();
    expect(media.listenerCount()).toBe(1);
    dispose();
    dispose = undefined;
    expect(media.listenerCount()).toBe(0);
  });
});

describe("zoom", () => {
  it("clamps to 90%–160% and snaps to 10% steps", () => {
    expect(ZOOM_MIN).toBe(0.9);
    expect(ZOOM_MAX).toBe(1.6);
    expect(clampZoom(0.5)).toBe(0.9);
    expect(clampZoom(3)).toBe(1.6);
    expect(clampZoom(1.24)).toBe(1.2);
    expect(clampZoom(1.26)).toBe(1.3);
    expect(clampZoom(Number.NaN)).toBe(1);
  });

  it("zoomIn / zoomOut stop at the limits and persist", () => {
    installMatchMedia(false);
    const store = useAppearanceStore.getState();
    for (let i = 0; i < 20; i++) store.zoomIn();
    expect(useAppearanceStore.getState().zoom).toBe(1.6);
    expect(window.localStorage.getItem(ZOOM_STORAGE_KEY)).toBe("1.6");
    for (let i = 0; i < 20; i++) store.zoomOut();
    expect(useAppearanceStore.getState().zoom).toBe(0.9);
    store.resetZoom();
    expect(useAppearanceStore.getState().zoom).toBe(1);
  });

  it("readZoom clamps a tampered stored value", () => {
    window.localStorage.setItem(ZOOM_STORAGE_KEY, "9");
    expect(readZoom()).toBe(1.6);
    window.localStorage.setItem(ZOOM_STORAGE_KEY, "abc");
    expect(readZoom()).toBe(1);
  });

  it("web build zooms with CSS zoom on <html>", () => {
    useAppearanceStore.getState().setZoom(1.3);
    expect(document.documentElement.style.getPropertyValue("--app-zoom")).toBe("1.3");
    useAppearanceStore.getState().setZoom(1);
    expect(document.documentElement.style.getPropertyValue("--app-zoom")).toBe("");
  });

  it("desktop build delegates to the Electron bridge instead of CSS", () => {
    const setZoomFactor = vi.fn();
    window.studioDesktop = { setZoomFactor, onZoomCommand: () => () => {} };
    useAppearanceStore.getState().setZoom(1.4);
    expect(setZoomFactor).toHaveBeenLastCalledWith(1.4);
    expect(document.documentElement.style.getPropertyValue("--app-zoom")).toBe("");
  });

  it("desktop menu commands drive the store", () => {
    installMatchMedia(false);
    let handler: ((c: "in" | "out" | "reset") => void) | undefined;
    window.studioDesktop = {
      setZoomFactor: vi.fn(),
      onZoomCommand: (h) => {
        handler = h;
        return () => {
          handler = undefined;
        };
      },
    };
    dispose = initAppearance();
    handler?.("in");
    expect(useAppearanceStore.getState().zoom).toBe(1.1);
    handler?.("reset");
    expect(useAppearanceStore.getState().zoom).toBe(1);
  });

  it("Ctrl/⌘ + − 0 shortcuts", () => {
    const plus = key({ key: "=", metaKey: true });
    expect(handleZoomShortcut(plus)).toBe(true);
    expect(plus.defaultPrevented).toBe(true);
    expect(useAppearanceStore.getState().zoom).toBe(1.1);

    handleZoomShortcut(key({ key: "-", ctrlKey: true }));
    handleZoomShortcut(key({ key: "-", ctrlKey: true }));
    expect(useAppearanceStore.getState().zoom).toBe(0.9);

    handleZoomShortcut(key({ key: "0", metaKey: true }));
    expect(useAppearanceStore.getState().zoom).toBe(1);

    const plain = key({ key: "=" });
    expect(handleZoomShortcut(plain)).toBe(false);
    expect(plain.defaultPrevented).toBe(false);
  });
});
