import "@testing-library/jest-dom/vitest";
import { emptyModel, modelToText } from "@ep133/core/model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Ep133Unit, resetSessionKeys } from "@/components/beat/Ep133Unit";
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

/** Integration checks for P3 rows (KEYS, note repeat) through the real Ep133Unit. */
describe("panel P3 — Ep133Unit integration", () => {
  let audition: ReturnType<typeof vi.fn>;
  let local: ReturnType<typeof vi.fn>;
  let pitched: ReturnType<typeof vi.fn>;
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    window.localStorage.clear();
    resetSessionKeys();
    pid = 1;
    useKeymapStore.getState().resetKeymap();
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    if (!Element.prototype.getAnimations) Element.prototype.getAnimations = () => [];
    fetchMock = vi.fn().mockImplementation(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, result: "ok" }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    useStudioStore.setState({ server: null, pass: null, playingMark: null, browserSound: false });
    usePadsStore.setState({ project: null, pads: {}, deviceSelection: null, loaded: false, loading: false });
    useDeviceStore.setState({ deviceTransport: null });
    const m = emptyModel();
    audition = vi.fn(async () => {});
    local = vi.fn();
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
      auditionPad: audition as unknown as (pad: string, velocity?: number) => Promise<void>,
      auditionPadLocal: local as unknown as (pad: string, velocity?: number) => void,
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
  let pid = 1;
  const down = (el: Element) => {
    const id = pid++;
    fireEvent.pointerDown(el, { button: 0, isPrimary: true, pointerId: id });
    return id;
  };
  const up = (el: Element, id: number) => fireEvent.pointerUp(el, { button: 0, pointerId: id });
  const tap = (el: Element) => up(el, down(el));

  it("9.1: select A5, KEYS → every pad plays A5 pitched (local synth only), labels show the notes; KEYS again exits", () => {
    render(<Ep133Unit />);
    tap(padBtn("5"));
    expect(audition).toHaveBeenCalledWith("A5", 100);
    tap(btn("Keys chromatic mode"));
    expect(btn("Keys chromatic mode")).toHaveAttribute("aria-pressed", "true");
    expect(padBtn(".")).toHaveTextContent("C3");
    expect(padBtn("9")).toHaveTextContent("B3");
    tap(padBtn("."));
    tap(padBtn("9"));
    expect(pitched.mock.calls).toEqual([
      ["A5", 100, 0],
      ["A5", 100, 11],
    ]);
    expect(audition).toHaveBeenCalledTimes(1);
    // Nothing went to the server / a unit.
    expect(fetchMock.mock.calls.filter(([u]) => String(u).includes("/api/audition"))).toEqual([]);
    tap(btn("Keys chromatic mode"));
    expect(btn("Keys chromatic mode")).toHaveAttribute("aria-pressed", "false");
    tap(padBtn("9"));
    expect(audition).toHaveBeenLastCalledWith("A9", 100);
  });

  it("9.2 / 9.3: hold KEYS + + raises the octave, hold KEYS + pad transposes; kept for the session after a remount", () => {
    const { unmount } = render(<Ep133Unit />);
    tap(btn("Keys chromatic mode"));
    const keys = btn("Keys chromatic mode");
    const k = down(keys);
    tap(btn("Plus"));
    tap(padBtn("2")); // root E
    up(keys, k);
    expect(keys).toHaveAttribute("aria-pressed", "true");
    expect(padBtn(".")).toHaveTextContent("E4");
    expect(pitched).not.toHaveBeenCalled();
    tap(padBtn("."));
    expect(pitched).toHaveBeenLastCalledWith("A.", 100, 16);
    unmount();
    render(<Ep133Unit />);
    tap(btn("Keys chromatic mode"));
    expect(padBtn(".")).toHaveTextContent("E4");
  });

  it("9.6: KEYS + RECORD arm + pad writes the selected sound's track at the cursor", () => {
    render(<Ep133Unit />);
    tap(padBtn("3"));
    tap(btn("Keys chromatic mode"));
    tap(btn("Plus"));
    tap(btn("Record step arm"));
    tap(padBtn("7"));
    const t = useEditorStore.getState().model?.tracks.find((tr) => tr.name === "A3");
    expect(t?.symbols[1]).toBe("x");
    expect(pitched).toHaveBeenCalledTimes(1);
  });

  it("8.5: hold TIMING + pad repeats the pad at the TIMING interval until released", () => {
    vi.useFakeTimers();
    render(<Ep133Unit />);
    const timing = btn(/^Timing/);
    const t = down(timing);
    const p = down(padBtn("4"));
    expect(local).toHaveBeenCalledTimes(1);
    // 96 BPM, 1/16 → 156.25 ms.
    act(() => {
      vi.advanceTimersByTime(320);
    });
    expect(local).toHaveBeenCalledTimes(3);
    up(padBtn("4"), p);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(local).toHaveBeenCalledTimes(3);
    up(timing, t);
  });

  it("8.6: TIMING → SHIFT + pad latches; the same combo releases", () => {
    vi.useFakeTimers();
    render(<Ep133Unit />);
    tap(btn(/^Timing/));
    tap(btn("Shift modifier"));
    tap(padBtn("6"));
    act(() => {
      vi.advanceTimersByTime(320);
    });
    expect(local).toHaveBeenCalledTimes(3);
    tap(btn(/^Timing/));
    tap(btn("Shift modifier"));
    tap(padBtn("6"));
    const n = local.mock.calls.length;
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(local).toHaveBeenCalledTimes(n);
  });
});
