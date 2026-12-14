import "@testing-library/jest-dom/vitest";
import { emptyModel, modelToText } from "@ep133/core/model";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Ep133Unit } from "@/components/beat/Ep133Unit";
import { useKeymapStore } from "@/components/beat/keymap-store";
import { bindKey, DEFAULT_KEYMAP } from "@/components/beat/pad-keymap";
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

describe("panel holds — pointer, keyboard and mixed (panel parity P1)", () => {
  let audition: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    window.localStorage.clear();
    useKeymapStore.getState().resetKeymap();
    useKeymapStore.getState().setCapturing(false);
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    if (!Element.prototype.getAnimations) {
      Element.prototype.getAnimations = () => [];
    }
    const fetchMock = vi.fn().mockImplementation(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, result: "ok" }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    useStudioStore.setState({ server: null, pass: null, playingMark: null, browserSound: false });
    usePadsStore.setState({
      project: null,
      pads: {},
      deviceSelection: null,
      loaded: false,
      loading: false,
      statusError: false,
    });
    useDeviceStore.setState({ deviceTransport: null });
    const m = emptyModel();
    useEditorStore.setState({
      name: "alpha",
      text: modelToText(m),
      model: m,
      pattern: null,
      issues: [],
      warnings: [],
      stale: false,
      highlightedPad: null,
      keyboardPads: true,
      history: [],
      future: [],
    });
    useI18nStore.getState().setLocale("en");
    useI18nStore.getState().setMode("beginner");
    // The component reads `auditionPad` from the store at render, so stub it before rendering.
    audition = vi.fn(async () => {});
    useEditorStore.setState({
      auditionPad: audition as unknown as (pad: string, velocity?: number) => Promise<void>,
    });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  const auditioned = () => audition.mock.calls.map(([padLabel]) => padLabel);
  const pointerDown = (el: Element) =>
    fireEvent.pointerDown(el, { button: 0, isPrimary: true, pointerId: 1 });
  const pointerUp = (el: Element) => fireEvent.pointerUp(el, { button: 0, isPrimary: true, pointerId: 1 });

  it("mouse holds KEYS while the keyboard plays a pad: a combo, KEYS is not toggled on release", () => {
    render(<Ep133Unit />);
    const keys = screen.getByRole("button", { name: "Keys chromatic mode" });
    pointerDown(keys);
    fireEvent.keyDown(window, { code: "Numpad5", key: "5" });
    fireEvent.keyUp(window, { code: "Numpad5", key: "5" });
    pointerUp(keys);
    // P3: hold KEYS + pad transposes (§9.3) instead of sounding the pad.
    expect(auditioned()).toEqual([]);
    expect(keys).toHaveAttribute("aria-pressed", "false");
    // A plain click (down + up with nothing in between) keeps the single-press meaning.
    pointerDown(keys);
    pointerUp(keys);
    expect(keys).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(keys, { detail: 0 }); // keyboard activation of the focused button
    expect(keys).toHaveAttribute("aria-pressed", "false");
  });

  it("a keyboard-held fn key + pads: hold TEMPO (bound key) and type 1 2 0 to set the BPM", () => {
    useKeymapStore.getState().setKeymap(bindKey(DEFAULT_KEYMAP, "KeyT", "fn:TEMPO"));
    render(<Ep133Unit />);
    fireEvent.keyDown(window, { code: "KeyT", key: "t" });
    fireEvent.keyDown(window, { code: "KeyT", key: "t", repeat: true }); // no auto-repeat retrigger
    for (const code of ["Numpad1", "Numpad2", "Numpad0"]) {
      fireEvent.keyDown(window, { code, key: code.slice(-1) });
      fireEvent.keyUp(window, { code, key: code.slice(-1) });
    }
    expect(useEditorStore.getState().model?.bpm).toBe(96);
    fireEvent.keyUp(window, { code: "KeyT", key: "t" });
    expect(useEditorStore.getState().model?.bpm).toBe(120);
    expect(auditioned()).toEqual([]);
  });

  it("mouse holds TEMPO and clicks number pads to type a BPM", () => {
    render(<Ep133Unit />);
    const tempo = screen.getByRole("button", { name: "Tempo / Loop" });
    pointerDown(tempo);
    for (const name of [/Pad A1/, /Pad A4/, /Pad A0/]) {
      const p = screen.getByRole("button", { name });
      pointerDown(p);
      pointerUp(p);
    }
    pointerUp(tempo);
    expect(useEditorStore.getState().model?.bpm).toBe(140);
  });

  it("a pointer release outside the key (lost capture / cancel) still releases the hold", () => {
    render(<Ep133Unit />);
    const keys = screen.getByRole("button", { name: "Keys chromatic mode" });
    pointerDown(keys);
    fireEvent.pointerCancel(keys, { pointerId: 1 });
    // released as a plain click → toggles
    expect(keys).toHaveAttribute("aria-pressed", "true");
  });

  it("mouse holds SHIFT, then TEMPO = loop; SHIFT does not stay latched afterwards", () => {
    useStudioStore.setState({ loop: false });
    render(<Ep133Unit />);
    const shift = screen.getByRole("button", { name: "Shift modifier" });
    pointerDown(shift);
    expect(shift).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Tempo / Loop" }));
    expect(useStudioStore.getState().loop).toBe(true);
    pointerUp(shift);
    expect(shift).toHaveAttribute("aria-pressed", "false");
  });

  it("a SHIFT click latches and the next key consumes it, whatever the key (A21)", () => {
    render(<Ep133Unit />);
    const shift = screen.getByRole("button", { name: "Shift modifier" });
    for (const name of ["Plus", "Minus", "Timing / Correct", "Fader target", "Select group B"]) {
      fireEvent.click(shift);
      expect(shift).toHaveAttribute("aria-pressed", "true");
      fireEvent.click(screen.getByRole("button", { name }));
      expect(shift).toHaveAttribute("aria-pressed", "false");
    }
  });

  it("MAIN −/+ no longer change the BPM; TIMING no longer cycles the grid (A3, A7)", () => {
    render(<Ep133Unit />);
    fireEvent.click(screen.getByRole("button", { name: "Plus" }));
    fireEvent.click(screen.getByRole("button", { name: "Minus" }));
    expect(useEditorStore.getState().model?.bpm).toBe(96);
    fireEvent.click(screen.getByRole("button", { name: "Timing / Correct" }));
    expect(useEditorStore.getState().model?.grid).toBe("1/16");
    expect(screen.getByRole("button", { name: /Knob X: Note interval/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Knob Y: Swing/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Main / Commit" }));
    expect(screen.getByRole("button", { name: /Knob X: Input gain \(approx\)/ })).toBeInTheDocument();
  });
});
