import "@testing-library/jest-dom/vitest";
import { emptyModel, modelToText } from "@ep133/core/model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Ep133Unit } from "@/components/beat/Ep133Unit";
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

/** Integration checks for P2 panel rows, through the real Ep133Unit (mouse input). */
describe("panel P2 — Ep133Unit integration", () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    window.localStorage.clear();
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
    });
    useI18nStore.getState().setLocale("en");
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  const btn = (name: string | RegExp) => screen.getByRole("button", { name });
  const down = (el: Element) => fireEvent.pointerDown(el, { button: 0, isPrimary: true, pointerId: 1 });
  const up = (el: Element) => fireEvent.pointerUp(el, { button: 0, isPrimary: true, pointerId: 1 });
  const tap = (el: Element) => {
    down(el);
    up(el);
  };
  const track = (name: string) => useEditorStore.getState().model?.tracks.find((t) => t.name === name);
  const bars = () => (useEditorStore.getState().model?.tracks[0]?.symbols.length ?? 0) / 16;

  it("2.11 + 2.12: walk the cursor with +, arm RECORD, tap a pad → written at that step", () => {
    render(<Ep133Unit />);
    tap(btn("Plus"));
    tap(btn("Plus"));
    tap(btn("Record step arm"));
    tap(btn(/Pad A1\b/));
    const t = track("A1");
    expect(t?.symbols[2]).toBe("x");
    expect(t?.symbols.filter((s) => s !== ".")).toHaveLength(1);
  });

  it("2.6: RECORD then + doubles the pattern to 2 bars; + again → 3", () => {
    render(<Ep133Unit />);
    tap(btn("Record step arm"));
    tap(btn("Plus"));
    expect(bars()).toBe(2);
    tap(btn("Plus"));
    expect(bars()).toBe(3);
  });

  it("2.1: RECORD → PLAY does not start playback until the count-in ends", () => {
    vi.useFakeTimers();
    render(<Ep133Unit />);
    tap(btn("Record step arm"));
    tap(btn("Play pattern"));
    const playCalls = () => fetchMock.mock.calls.filter(([url]) => String(url).includes("play")).length;
    expect(playCalls()).toBe(0);
    act(() => {
      vi.advanceTimersByTime((60000 / 96) * 4 + 50);
    });
    expect(playCalls()).toBe(1);
  });

  it("3.3: hold ERASE + pad for a second clears that pad's notes (TRK)", () => {
    vi.useFakeTimers();
    const m = emptyModel();
    m.tracks.push({ name: "A4", symbols: [..."x...x...x...x..."], notes: "", target: null });
    useEditorStore.setState({ model: m, text: modelToText(m) });
    render(<Ep133Unit />);
    const erase = btn("Erase / System");
    const p = btn(/Pad A4\b/);
    down(erase);
    fireEvent.pointerDown(p, { button: 0, isPrimary: true, pointerId: 2 });
    act(() => {
      vi.advanceTimersByTime(1100);
    });
    fireEvent.pointerUp(p, { button: 0, isPrimary: true, pointerId: 2 });
    up(erase);
    expect(track("A4")?.symbols.every((s) => s === ".")).toBe(true);
    expect(track("kick")?.symbols.some((s) => s !== ".")).toBe(true);
  });

  it("3.4: hold ERASE + GROUP for a second clears the pattern, group not switched", () => {
    vi.useFakeTimers();
    render(<Ep133Unit />);
    const erase = btn("Erase / System");
    const g = btn("Select group C");
    down(erase);
    fireEvent.pointerDown(g, { button: 0, isPrimary: true, pointerId: 2 });
    act(() => {
      vi.advanceTimersByTime(1100);
    });
    fireEvent.pointerUp(g, { button: 0, isPrimary: true, pointerId: 2 });
    up(erase);
    const model = useEditorStore.getState().model;
    expect(model?.tracks.every((t) => t.symbols.every((s) => s === "."))).toBe(true);
    expect(btn(/Pad A1\b/)).toBeInTheDocument();
  });

  it("4.1 + 4.2: SHIFT + A empties the pattern, SHIFT + B undoes it", () => {
    render(<Ep133Unit />);
    const before = useEditorStore.getState().text;
    tap(btn("Shift modifier"));
    tap(btn("Select group A"));
    expect(useEditorStore.getState().model?.tracks.every((t) => t.symbols.every((s) => s === "."))).toBe(
      true,
    );
    tap(btn("Shift modifier"));
    tap(btn("Select group B"));
    expect(useEditorStore.getState().text).toBe(before);
  });

  it("4.3 + 4.4: SHIFT + C copies bar 1, SHIFT + D pastes it onto bar 2", () => {
    render(<Ep133Unit />);
    tap(btn("Record step arm"));
    tap(btn("Plus")); // 2 bars (empty second bar)
    tap(btn("Record step arm")); // disarm
    tap(btn("Shift modifier"));
    tap(btn("Select group C"));
    tap(btn("Shift modifier"));
    tap(btn("Plus")); // SHIFT + + → bar 2
    tap(btn("Shift modifier"));
    tap(btn("Select group D"));
    const kick = track("kick")?.symbols.join("") ?? "";
    expect(kick.slice(16)).toBe(kick.slice(0, 16));
    expect(kick.slice(0, 16)).toContain("x");
  });

  it("3.1: plain ERASE does not change the StepGrid brush", () => {
    render(<Ep133Unit />);
    tap(btn("Erase / System"));
    expect(useEditorStore.getState().brush).toBe("cycle");
  });
});

describe("pad velocity from the pointer (1.4, 近似)", () => {
  it("mouse = 100, Shift/Alt + click = 127, pen pressure maps to 1–127", async () => {
    const { pointerVelocity } = await import("@/components/beat/Ep133Unit");
    expect(pointerVelocity({ pointerType: "mouse", pressure: 0.5 })).toBe(100);
    expect(pointerVelocity({ pointerType: "mouse", shiftKey: true })).toBe(127);
    expect(pointerVelocity({ pointerType: "mouse", altKey: true })).toBe(127);
    expect(pointerVelocity({ pointerType: "pen", pressure: 0.25 })).toBe(32);
    expect(pointerVelocity(undefined)).toBe(100);
  });
});

describe("hold GROUP + −/+ loads saved patterns (6.5, 近似)", () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ ok: true }) })),
    );
    useStudioStore.setState({
      pass: null,
      browserSound: false,
      server: {
        library: {
          patterns: [
            { name: "one", text: "@bpm 100\n\nkick: x...|....|....|....\n" },
            { name: "two", text: "@bpm 110\n\nkick: x.x.|....|....|....\n" },
          ],
        },
      } as never,
    });
    useEditorStore.setState({ name: "alpha", history: [], future: [] });
    useI18nStore.getState().setLocale("en");
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    useStudioStore.setState({ server: null });
  });

  it("hold group B and click + twice → the second saved pattern is in the editor", () => {
    render(<Ep133Unit />);
    const g = screen.getByRole("button", { name: "Select group B" });
    const plus = screen.getByRole("button", { name: "Plus" });
    fireEvent.pointerDown(g, { button: 0, isPrimary: true, pointerId: 1 });
    for (let i = 0; i < 2; i++) {
      fireEvent.pointerDown(plus, { button: 0, isPrimary: true, pointerId: 2 });
      fireEvent.pointerUp(plus, { button: 0, isPrimary: true, pointerId: 2 });
    }
    fireEvent.pointerUp(g, { button: 0, isPrimary: true, pointerId: 1 });
    expect(useEditorStore.getState().name).toBe("two");
    expect(useEditorStore.getState().text).toContain("@bpm 110");
  });
});
