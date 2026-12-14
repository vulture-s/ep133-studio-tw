import "@testing-library/jest-dom/vitest";
import { emptyModel, modelToText } from "@ep133/core/model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FullState, PlaybackPass } from "@/api/types";
import { createFullFakeAudio } from "@/audio/__tests__/fake-audio";
import { getBrowserSynth } from "@/audio/synth-singleton";
import { Ep133Unit, resetSessionKeys, STICKY_HOLD_MS } from "@/components/beat/Ep133Unit";
import { useKeymapStore } from "@/components/beat/keymap-store";
import { resetP6Effects } from "@/components/beat/panel/p6-effects";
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
 * Red line: with a unit connected, panel behaviours added for parity (note repeat, latch,
 * arpeggio, KEYS, record-mode pads, timing correct, SOUND preview, punch-in, count-in,
 * sampling) play on the local browser synth only — zero `audition` commands. Only the
 * pre-existing direct pad press still sends one.
 */
describe("panel red line — a connected unit gets no audition from new panel behaviours", () => {
  const fake = createFullFakeAudio();
  let runCommand: ReturnType<typeof vi.fn>;
  let trigger: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    resetSessionKeys();
    resetP6Effects();
    useKeymapStore.getState().resetKeymap();
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    if (!Element.prototype.getAnimations) Element.prototype.getAnimations = () => [];
    vi.stubGlobal("AudioContext", fake.FakeAudioContext);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ ok: true, result: "ok" }),
      })),
    );
    const getUserMedia = vi.fn().mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }] });
    vi.stubGlobal("navigator", { ...window.navigator, mediaDevices: { getUserMedia } });
    runCommand = vi.fn(async () => "ok");
    useStudioStore.setState({
      server: {
        connection: { connected: true, port: "EP-133 MIDI", channel: 1, simulated: false, listening: true },
        ports: ["EP-133 MIDI"],
        port_error: null,
        playing: null,
        library: { patterns: [], songs: [] },
        kit: { aliases: {}, custom: {}, pads: [] },
      } as unknown as FullState,
      pass: null,
      playingMark: null,
      browserSound: true,
      view: "beat",
      runCommand: runCommand as unknown as ReturnType<typeof useStudioStore.getState>["runCommand"],
    });
    usePadsStore.setState({ project: null, pads: {}, deviceSelection: null, loaded: false, loading: false });
    useDeviceStore.setState({ deviceTransport: { playing: false, bpm: 120 } });
    const m = emptyModel();
    m.tracks.push({ name: "A4", symbols: [..."x...x...x...x..."], notes: "", target: null });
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
    });
    trigger = vi.spyOn(getBrowserSynth(), "trigger");
    useI18nStore.getState().setLocale("en");
  });

  afterEach(() => {
    cleanup();
    resetP6Effects();
    vi.restoreAllMocks();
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
  const up = (el: Element, id: number) =>
    fireEvent.pointerUp(el, { button: 0, isPrimary: true, pointerId: id });
  const tap = (el: Element) => up(el, down(el));
  const wait = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  const deviceAuditions = () => runCommand.mock.calls.filter((c) => c[0] === "audition");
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

  it("control: the pre-existing direct pad press still sends one audition to the unit", () => {
    render(<Ep133Unit />);
    tap(padBtn("5"));
    expect(deviceAuditions()).toEqual([["audition", { sound: "A5" }, "auditionFailed"]]);
  });

  it("8.5 note repeat (hold TIMING + pad) plays locally only", () => {
    render(<Ep133Unit />);
    const t = down(btn(/^Timing/));
    const p = down(padBtn("4"));
    wait(600);
    up(padBtn("4"), p);
    up(btn(/^Timing/), t);
    expect(trigger.mock.calls.length).toBeGreaterThanOrEqual(3);
    expect(deviceAuditions()).toEqual([]);
  });

  it("8.6 latched note repeat plays locally only, and stops on leaving TIMING mode", () => {
    render(<Ep133Unit />);
    tap(btn(/^Timing/));
    tap(btn("Shift modifier"));
    tap(padBtn("6"));
    wait(600);
    expect(trigger.mock.calls.length).toBeGreaterThanOrEqual(3);
    tap(btn("Main / Commit")); // leave TIMING mode
    wait(400);
    const n = trigger.mock.calls.length;
    wait(1500);
    expect(trigger.mock.calls.length).toBe(n);
    expect(deviceAuditions()).toEqual([]);
  });

  it("8.6 a latched note repeat stops on window blur", () => {
    render(<Ep133Unit />);
    tap(btn(/^Timing/));
    tap(btn("Shift modifier"));
    tap(padBtn("6"));
    wait(400);
    act(() => {
      window.dispatchEvent(new Event("blur"));
    });
    const n = trigger.mock.calls.length;
    wait(1500);
    expect(trigger.mock.calls.length).toBe(n);
  });

  it("8.6 a latched note repeat stops on unmount", () => {
    const { unmount } = render(<Ep133Unit />);
    tap(btn(/^Timing/));
    tap(btn("Shift modifier"));
    tap(padBtn("6"));
    wait(400);
    unmount();
    const n = trigger.mock.calls.length;
    wait(1500);
    expect(trigger.mock.calls.length).toBe(n);
  });

  it("9.1 / 8.7 KEYS pads and the KEYS arpeggio play locally only", () => {
    render(<Ep133Unit />);
    tap(btn("Keys chromatic mode"));
    tap(padBtn("1"));
    const t = down(btn(/^Timing/));
    const a = down(padBtn("2"));
    const b = down(padBtn("3"));
    wait(600);
    up(padBtn("2"), a);
    up(padBtn("3"), b);
    up(btn(/^Timing/), t);
    expect(trigger.mock.calls.length).toBeGreaterThanOrEqual(3);
    expect(deviceAuditions()).toEqual([]);
  });

  it("9.2 record-mode pads: hold RECORD + pad (stopped and playing) play locally only; the armed press keeps its old route", () => {
    render(<Ep133Unit />);
    const rec = () => btn("Record step arm");
    let r = down(rec());
    tap(padBtn("7")); // hold RECORD + pad while stopped = step write
    up(rec(), r);
    expect(trigger).toHaveBeenCalledTimes(1);
    startPass();
    r = down(rec());
    tap(padBtn("8")); // hold RECORD + pad while playing = overdub
    up(rec(), r);
    expect(trigger).toHaveBeenCalledTimes(2);
    expect(deviceAuditions()).toEqual([]);
  });

  it("9.2 control: RECORD armed (toggled) + pad is the pre-existing press and keeps its old route", () => {
    render(<Ep133Unit />);
    tap(btn("Record step arm"));
    tap(padBtn("7"));
    expect(deviceAuditions()).toHaveLength(1);
  });

  it("8.9 timing correct pads play locally only", () => {
    render(<Ep133Unit />);
    tap(btn("Shift modifier"));
    tap(btn(/^Timing/));
    tap(padBtn("4"));
    expect(trigger).toHaveBeenCalled();
    expect(deviceAuditions()).toEqual([]);
  });

  it("7.4 count-in clicks are local only", () => {
    render(<Ep133Unit />);
    tap(btn("Record step arm"));
    tap(btn(/^Play/));
    wait(2500);
    expect(deviceAuditions()).toEqual([]);
  });

  it("2.x SOUND preview plays locally only", () => {
    render(<Ep133Unit />);
    tap(btn(/^Sound/));
    tap(padBtn("3"));
    tap(btn("Plus"));
    expect(deviceAuditions()).toEqual([]);
  });

  it("11.4 punch-in (sticky FX + pad) sends nothing to the unit", () => {
    render(<Ep133Unit />);
    const fx = btn("FX / Output");
    const id = down(fx);
    wait(STICKY_HOLD_MS + 50);
    up(fx, id);
    const p = down(padBtn("2"));
    wait(200);
    up(padBtn("2"), p);
    expect(deviceAuditions()).toEqual([]);
  });

  it("12.5 pads while hands-free sampling play locally only", async () => {
    render(<Ep133Unit />);
    tap(btn("Sample / Chop"));
    tap(btn("Shift modifier"));
    tap(padBtn("5"));
    for (let i = 0; i < 6; i++) {
      await act(async () => {
        await Promise.resolve();
      });
    }
    tap(padBtn("6"));
    expect(deviceAuditions()).toEqual([]);
  });
  it("3.6 ERASE + SOUND clears only the pad's local sample — no command reaches the unit", () => {
    const local = vi.spyOn(getBrowserSynth(), "setLocalPadBuffer");
    render(<Ep133Unit />);
    tap(padBtn("4"));
    runCommand.mockClear();
    const e = down(btn("Erase / System"));
    const snd = down(btn(/^Sound/));
    wait(1100);
    up(btn(/^Sound/), snd);
    up(btn("Erase / System"), e);
    expect(local).toHaveBeenCalledWith("A4", null);
    expect(runCommand).not.toHaveBeenCalled();
  });
});
