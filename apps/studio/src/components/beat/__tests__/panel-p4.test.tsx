import "@testing-library/jest-dom/vitest";
import { emptyModel, modelToText } from "@ep133/core/model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PlaybackPass } from "@/api/types";
import { getBrowserSynth } from "@/audio/synth-singleton";
import { Ep133Unit, resetSessionKeys, STICKY_HOLD_MS } from "@/components/beat/Ep133Unit";
import { useKeymapStore } from "@/components/beat/keymap-store";
import { loadAutomation, saveAutomation } from "@/components/beat/panel/fader-automation";
import { PARAM } from "@/components/beat/panel/fader-params";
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
 * P4 through the real Ep133Unit. Every pointer event uses the SAME pointerId, like a real
 * mouse (one pointer), so a combo only works through the sticky hold (item 0).
 */
describe("panel P4 — Ep133Unit integration (sticky mouse hold, FADER, volume, automation)", () => {
  let audition: ReturnType<typeof vi.fn>;
  let local: ReturnType<typeof vi.fn>;
  let pitched: ReturnType<typeof vi.fn>;
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    resetSessionKeys();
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
    m.tracks.push({ name: "A4", symbols: [..."x...x...x...x..."], notes: "", target: null });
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
  const MOUSE = 1;
  const down = (el: Element) => fireEvent.pointerDown(el, { button: 0, isPrimary: true, pointerId: MOUSE });
  const up = (el: Element) => fireEvent.pointerUp(el, { button: 0, isPrimary: true, pointerId: MOUSE });
  const tap = (el: Element) => {
    down(el);
    up(el);
  };
  const wait = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  /** Mouse long-press: the key stays held after the button comes up (近似). */
  const longPress = (el: Element) => {
    down(el);
    wait(STICKY_HOLD_MS + 50);
    up(el);
  };
  const keys = () => btn("Keys chromatic mode");
  const faderKey = () => btn("Fader target");
  const slider = () => screen.getByRole("slider", { name: "Group Fader" });
  const dragFader = (dy: number) => {
    fireEvent.pointerDown(slider(), { button: 0, isPrimary: true, pointerId: MOUSE, clientY: 200 });
    fireEvent.pointerMove(window, { clientY: 200 + dy });
    fireEvent.pointerUp(window, { clientY: 200 + dy });
  };

  // ── Item 0: sticky hold ──
  it("item 0: sticky KEYS + −/+ changes the octave; the key looks pressed until clicked again", () => {
    render(<Ep133Unit />);
    tap(padBtn("5"));
    tap(keys());
    expect(padBtn(".")).toHaveTextContent("C3");
    longPress(keys());
    expect(keys()).toHaveAttribute("data-sticky-hold", "true");
    expect(screen.getByText(/HOLD: KEYS/)).toBeInTheDocument();
    // The long-press itself did not toggle KEYS mode off.
    expect(keys()).toHaveAttribute("aria-pressed", "true");
    tap(btn("Plus"));
    expect(padBtn(".")).toHaveTextContent("C4");
    tap(keys()); // ends the sticky hold (it was a combo → normal release, KEYS mode stays)
    expect(keys()).not.toHaveAttribute("data-sticky-hold");
    expect(keys()).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText(/HOLD: KEYS/)).toBeNull();
  });

  it("item 0: sticky KEYS + pad transposes; a short click keeps its single-press meaning", () => {
    render(<Ep133Unit />);
    longPress(keys());
    tap(padBtn("2")); // root E
    expect(pitched).not.toHaveBeenCalled();
    tap(keys());
    expect(keys()).toHaveAttribute("aria-pressed", "false");
    tap(keys()); // short click = KEYS on
    expect(keys()).toHaveAttribute("aria-pressed", "true");
    expect(padBtn(".")).toHaveTextContent("E3");
  });

  it("item 0: a sticky key released with nothing in between does nothing (no toggle)", () => {
    render(<Ep133Unit />);
    longPress(keys());
    tap(keys());
    expect(keys()).toHaveAttribute("aria-pressed", "false");
    expect(keys()).not.toHaveAttribute("data-sticky-hold");
  });

  it("item 0: sticky FADER + pad picks the fader parameter", () => {
    render(<Ep133Unit />);
    longPress(faderKey());
    tap(padBtn("8"));
    expect(audition).not.toHaveBeenCalled();
    tap(faderKey());
    expect(screen.getByText(/FADER: PITCH/)).toBeInTheDocument();
  });

  it("item 0: sticky ERASE + pad held 1 s clears that pad's notes (TRK)", () => {
    render(<Ep133Unit />);
    const erase = btn("Erase / System");
    longPress(erase);
    down(padBtn("4"));
    wait(1100);
    up(padBtn("4"));
    tap(erase);
    const track = useEditorStore.getState().model?.tracks.find((t) => t.name === "A4");
    expect(track?.symbols.every((s) => s === ".")).toBe(true);
  });

  it("item 0: sticky TIMING + pad repeats the pad until the pad is released", () => {
    render(<Ep133Unit />);
    const timing = btn(/^Timing/);
    longPress(timing);
    down(padBtn("4"));
    wait(320);
    expect(local).toHaveBeenCalledTimes(3);
    up(padBtn("4"));
    wait(1000);
    expect(local).toHaveBeenCalledTimes(3);
    tap(timing);
  });

  it("item 0: Escape releases every sticky key; a long hold with a combo in between is not sticky", () => {
    render(<Ep133Unit />);
    longPress(faderKey());
    longPress(btn(/^Timing/));
    expect(screen.getByText(/HOLD: FADER\+TIMING/)).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByText(/HOLD:/)).toBeNull();
    expect(faderKey()).not.toHaveAttribute("data-sticky-hold");
    // Mixed hold: KEYS held by one pointer, a pad by a second (touch) pointer → real combo,
    // so releasing KEYS releases it even after a long time.
    fireEvent.pointerDown(keys(), { button: 0, isPrimary: true, pointerId: 7 });
    fireEvent.pointerDown(padBtn("2"), { button: 0, isPrimary: true, pointerId: 8 });
    fireEvent.pointerUp(padBtn("2"), { button: 0, isPrimary: true, pointerId: 8 });
    wait(STICKY_HOLD_MS + 50);
    fireEvent.pointerUp(keys(), { button: 0, isPrimary: true, pointerId: 7 });
    expect(keys()).not.toHaveAttribute("data-sticky-hold");
    expect(screen.queryByText(/HOLD:/)).toBeNull();
  });

  // ── FADER / volume → local sound ──
  it("1.11 / 10.4: dragging the fader sets the group's level in the browser sound (default LEVEL)", () => {
    render(<Ep133Unit />);
    expect(slider()).toHaveAttribute("aria-valuenow", "80");
    dragFader(24); // 1.2 px per unit → −20
    expect(slider()).toHaveAttribute("aria-valuenow", "60");
    expect(getBrowserSynth().getGroupMix("A")?.gain).toBeCloseTo(0.75);
    expect(getBrowserSynth().getGroupMix("B")?.gain).toBeCloseTo(1);
    // Nothing was sent anywhere.
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("10.6: panel SHIFT + fader drag is fine (one third of the speed)", () => {
    render(<Ep133Unit />);
    tap(btn("Shift modifier"));
    dragFader(36); // 1.2 × 3 = 3.6 px per unit → −10
    expect(slider()).toHaveAttribute("aria-valuenow", "70");
  });

  it("10.4: hold FADER + pad 4 (LPF) then the fader closes the group's low-pass", () => {
    render(<Ep133Unit />);
    longPress(faderKey());
    tap(padBtn("4"));
    tap(faderKey());
    dragFader(60); // 100 → 50
    expect(getBrowserSynth().getGroupMix("A")?.lpfHz).toBeLessThan(2000);
  });

  it("6.6: sticky GROUP B + fader = group B's project volume", () => {
    render(<Ep133Unit />);
    const groupB = btn("Select group B");
    longPress(groupB);
    dragFader(60); // 100 → 50
    tap(groupB);
    expect(getBrowserSynth().getGroupMix("B")?.gain).toBeCloseTo(0.5);
    expect(getBrowserSynth().getGroupMix("A")?.gain).toBeCloseTo(1);
  });

  it("1.10 / A22: the VOLUME knob sets the browser sound's master level", () => {
    render(<Ep133Unit />);
    const vol = btn("Master Volume");
    fireEvent.pointerDown(vol, { button: 0, isPrimary: true, pointerId: MOUSE, clientY: 200 });
    fireEvent.pointerMove(window, { clientY: 200 + 2 * 32 }); // 82 → 50
    fireEvent.pointerUp(window, { clientY: 264 });
    expect(getBrowserSynth().getMasterLevel()).toBeCloseTo(0.425);
  });

  // ── Automation ──
  it("2.13 / A12 / 10.3: sticky RECORD + fader records automation at the step (saved with the pattern); hold FADER blinks it", () => {
    render(<Ep133Unit />);
    const record = btn("Record step arm");
    longPress(record);
    dragFader(24); // LEVEL 60 at the cursor (step 0)
    tap(record);
    expect(loadAutomation("alpha").A?.[PARAM.LEVEL]).toEqual({ 0: 60 });
    longPress(faderKey());
    expect(padBtn("7")).toHaveAttribute("data-fader-automation", "true");
    expect(padBtn("4")).not.toHaveAttribute("data-fader-automation");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(padBtn("7")).not.toHaveAttribute("data-fader-automation");
  });

  it("3.7: stopped, sticky ERASE + FADER held 2 s erases the group's automation (FDR → DEL)", () => {
    saveAutomation("alpha", { A: { [PARAM.LEVEL]: { 0: 10 }, [PARAM.PAN]: { 4: 90 } }, B: { 0: { 0: 5 } } });
    render(<Ep133Unit />);
    const erase = btn("Erase / System");
    longPress(erase);
    down(faderKey());
    wait(2100);
    up(faderKey());
    tap(erase);
    expect(loadAutomation("alpha").A).toBeUndefined();
    expect(loadAutomation("alpha").B).toBeDefined();
  });

  it("3.9: ERASE + FADER + pad erases one parameter's automation", () => {
    saveAutomation("alpha", { A: { [PARAM.LEVEL]: { 0: 10 }, [PARAM.PAN]: { 4: 90 } } });
    render(<Ep133Unit />);
    const erase = btn("Erase / System");
    longPress(erase);
    longPress(faderKey());
    tap(padBtn("3")); // PAN
    fireEvent.keyDown(window, { key: "Escape" });
    const a = loadAutomation("alpha").A;
    expect(a?.[PARAM.PAN]).toBeUndefined();
    expect(a?.[PARAM.LEVEL]).toEqual({ 0: 10 });
  });
  /** A looping 1-bar pass of the editor pattern at 120 BPM (one 1/16 step = 125 ms). */
  const startPass = () => {
    const editor = useEditorStore.getState();
    const pass = {
      type: "pass",
      time: Date.now() / 1000,
      label: "pattern",
      started_at: Date.now() / 1000,
      duration: 2,
      loop: true,
      number: 1,
      info: {
        seconds: 2,
        order: [0],
        sections: [
          {
            label: "pattern",
            bpm: 120,
            beats: 4,
            seconds: 2,
            patterns: [{ name: editor.name, source: editor.text, length: 16, step_beats: 0.25 }],
          },
        ],
      },
    } as unknown as PlaybackPass;
    act(() => {
      useStudioStore.setState({ pass });
    });
  };

  it("A12 / 10.4: playing, automation lanes drive the group's level step by step (latched)", () => {
    saveAutomation("alpha", { A: { [PARAM.LEVEL]: { 0: 20, 8: 100 } } });
    render(<Ep133Unit />);
    startPass();
    wait(60); // step 0
    expect(getBrowserSynth().getGroupMix("A")?.gain).toBeCloseTo(0.25);
    wait(1000); // step 8
    expect(getBrowserSynth().getGroupMix("A")?.gain).toBeCloseTo(1.25);
    act(() => {
      useStudioStore.setState({ pass: null });
    });
    wait(60);
    // Stopped: back to the fader's own value (default LEVEL 80).
    expect(getBrowserSynth().getGroupMix("A")?.gain).toBeCloseTo(1);
  });

  it("3.8: playing, sticky ERASE + FADER deletes the movements the playhead passes; the fader returns on release", () => {
    saveAutomation("alpha", { A: { [PARAM.LEVEL]: { 0: 20, 8: 100 }, [PARAM.PAN]: { 4: 90 } } });
    render(<Ep133Unit />);
    dragFader(12); // LEVEL 70 before playing
    startPass();
    wait(30);
    const erase = btn("Erase / System");
    longPress(erase);
    longPress(faderKey());
    dragFader(-12); // moved during the live erase
    wait(1100); // playhead passes steps 4 and 8
    fireEvent.keyDown(window, { key: "Escape" });
    const a = loadAutomation("alpha").A;
    expect(a?.[PARAM.LEVEL]?.[8]).toBeUndefined();
    expect(a?.[PARAM.PAN]?.[4]).toBeUndefined();
    expect(slider()).toHaveAttribute("aria-valuenow", "70");
  });
  it("item 0: the key guide labels the long-press sticky hold as approx (beginner inspector)", () => {
    render(<Ep133Unit />);
    fireEvent.mouseEnter(keys());
    expect(screen.getByText(/long-press a key/)).toBeInTheDocument();
  });
});
