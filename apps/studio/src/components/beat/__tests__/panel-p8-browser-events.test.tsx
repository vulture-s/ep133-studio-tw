import "@testing-library/jest-dom/vitest";
import { emptyModel, modelToText } from "@ep133/core/model";
import { segMaskOf } from "@ep133/hardware/screen";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Ep133Unit, resetSessionKeys, STICKY_HOLD_MS } from "@/components/beat/Ep133Unit";
import { useKeymapStore } from "@/components/beat/keymap-store";
import { useDeviceStore } from "@/stores/device-store";
import { useEditorStore } from "@/stores/editor-store";
import { useI18nStore } from "@/stores/i18n-store";
import { usePadsStore } from "@/stores/pads-store";
import { useStudioStore } from "@/stores/studio-store";

class FakeResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

/**
 * P8a: the event order a real browser (the packaged Electron app) sends for one mouse click on
 * a panel key — pointerdown, pointerup, then lostpointercapture (the key captured the pointer)
 * and the native click. jsdom alone never fires lostpointercapture, which hid a bug where the
 * second "release" ended the sticky hold the long-press had just started.
 */
describe("panel P8a — real browser pointer event order", () => {
  let pitched: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    resetSessionKeys();
    useKeymapStore.getState().resetKeymap();
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    if (!Element.prototype.getAnimations) Element.prototype.getAnimations = () => [];
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async () => ({ ok: true, status: 200, json: async () => ({ ok: true }) })),
    );
    useStudioStore.setState({ server: null, pass: null, playingMark: null, browserSound: false });
    usePadsStore.setState({ project: null, pads: {}, deviceSelection: null, loaded: false, loading: false });
    useDeviceStore.setState({ deviceTransport: null });
    const m = emptyModel();
    pitched = vi.fn();
    useEditorStore.setState({
      name: "alpha",
      text: modelToText(m),
      model: m,
      pattern: null,
      issues: [],
      warnings: [],
      stale: false,
      brush: "cycle",
      keyboardPads: false,
      history: [],
      future: [],
      auditionPad: vi.fn(async () => {}) as unknown as (pad: string, velocity?: number) => Promise<void>,
      auditionPadPitched: pitched as unknown as (label: string, velocity: number, semitones: number) => void,
    });
    useI18nStore.getState().setLocale("en");
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  const btn = (name: string | RegExp) => screen.getByRole("button", { name });
  const padBtn = (key: string) => btn(key === "." ? /Pad A\./ : new RegExp(`Pad A${key}\\b`));
  const keys = () => btn("Keys chromatic mode");
  const MOUSE = 1;
  const wait = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  /** Everything Chromium sends for one press of a captured key, in order. */
  const browserClick = (el: Element, holdMs = 60) => {
    fireEvent.pointerDown(el, { button: 0, isPrimary: true, pointerId: MOUSE, pointerType: "mouse" });
    wait(holdMs);
    fireEvent.pointerUp(el, { button: 0, isPrimary: true, pointerId: MOUSE, pointerType: "mouse" });
    fireEvent.lostPointerCapture(el, { pointerId: MOUSE, pointerType: "mouse" });
    fireEvent.click(el, { detail: 1 });
  };

  it("sticky KEYS survives the lostpointercapture + click that follow pointerup; KEYS + + then sets the octave", () => {
    render(<Ep133Unit />);
    browserClick(padBtn("5"));
    browserClick(keys());
    expect(keys()).toHaveAttribute("aria-pressed", "true");
    browserClick(keys(), STICKY_HOLD_MS + 100);
    expect(keys()).toHaveAttribute("data-sticky-hold", "true");
    expect(keys()).toHaveAttribute("aria-pressed", "true");
    browserClick(btn("Plus"));
    expect(padBtn(".")).toHaveTextContent("C4");
    browserClick(keys()); // ends the sticky hold, KEYS mode stays on
    expect(keys()).not.toHaveAttribute("data-sticky-hold");
    expect(keys()).toHaveAttribute("aria-pressed", "true");
    browserClick(padBtn("."));
    expect(pitched).toHaveBeenLastCalledWith("A5", 100, 12);
  });

  it("a short browser click still toggles KEYS once (no double toggle from the extra events)", () => {
    render(<Ep133Unit />);
    browserClick(keys());
    expect(keys()).toHaveAttribute("aria-pressed", "true");
    browserClick(keys());
    expect(keys()).toHaveAttribute("aria-pressed", "false");
  });

  it("sticky ERASE / FADER / SHIFT long-press stay held after the browser's trailing events", () => {
    render(<Ep133Unit />);
    for (const name of ["Erase / System", "Fader target", "Shift modifier"]) {
      browserClick(btn(name), STICKY_HOLD_MS + 100);
      expect(btn(name)).toHaveAttribute("data-sticky-hold", "true");
      browserClick(btn(name));
      expect(btn(name)).not.toHaveAttribute("data-sticky-hold");
    }
  });

  it("a key long-held as the second half of a combo (ERASE down + FADER held) is not left sticky", () => {
    render(<Ep133Unit />);
    const erase = btn("Erase / System");
    fireEvent.pointerDown(erase, { button: 0, isPrimary: true, pointerId: 2, pointerType: "touch" });
    browserClick(btn("Fader target"), STICKY_HOLD_MS + 100);
    fireEvent.pointerUp(erase, { button: 0, isPrimary: true, pointerId: 2, pointerType: "touch" });
    expect(btn("Fader target")).not.toHaveAttribute("data-sticky-hold");
    expect(erase).not.toHaveAttribute("data-sticky-hold");
    expect(screen.queryByText(/HOLD:/)).toBeNull();
  });

  it("7-segment: screen codes in either letter case light segments (TUN, SET, FDR, RES no longer blank)", () => {
    for (const code of ["TUN", "SET", "FDR", "RES", "DEL", "BPM".slice(0, 2), "OFF", "HLD"]) {
      for (const ch of code) expect(segMaskOf(ch), `${code}:${ch}`).toBeGreaterThan(0);
    }
    expect(segMaskOf("T")).toBe(segMaskOf("t"));
    expect(segMaskOf("n")).toBe(segMaskOf("N"));
    expect(segMaskOf("S")).toBe(segMaskOf("5"));
    // Letters a 7-segment digit cannot draw stay blank rather than showing a wrong glyph.
    expect(segMaskOf("M")).toBe(0);
    expect(segMaskOf("W")).toBe(0);
  });
});
