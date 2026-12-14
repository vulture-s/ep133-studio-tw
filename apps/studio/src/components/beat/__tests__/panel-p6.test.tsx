import "@testing-library/jest-dom/vitest";
import { emptyModel, modelToText } from "@ep133/core/model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PlaybackPass } from "@/api/types";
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

/** P6 through the real Ep133Unit — one mouse pointer, so combos use the sticky hold. */
describe("panel P6 — Ep133Unit integration (FX, punch-in, solo, output, SAMPLE, CHOP, tempo match)", () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  // One fake audio graph for the file: the browser-synth singleton keeps its first context.
  const fake = createFullFakeAudio();
  let getUserMedia: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    resetSessionKeys();
    resetP6Effects();
    useKeymapStore.getState().resetKeymap();
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    if (!Element.prototype.getAnimations) Element.prototype.getAnimations = () => [];
    vi.stubGlobal("AudioContext", fake.FakeAudioContext);
    getUserMedia = vi.fn().mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }] });
    vi.stubGlobal("navigator", { ...window.navigator, mediaDevices: { getUserMedia } });
    fetchMock = vi.fn().mockImplementation(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, result: "ok" }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    useStudioStore.setState({
      server: null,
      pass: null,
      playingMark: null,
      browserSound: false,
      view: "beat",
    });
    usePadsStore.setState({ project: null, pads: {}, deviceSelection: null, loaded: false, loading: false });
    useDeviceStore.setState({ deviceTransport: null });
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
      auditionPad: vi.fn(async () => {}) as unknown as (pad: string, velocity?: number) => Promise<void>,
    });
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
  const padBtn = (key: string, g = "A") =>
    btn(key === "." ? new RegExp(`Pad ${g}\\.`) : new RegExp(`Pad ${g}${key}\\b`));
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
  const flush = async () => {
    for (let i = 0; i < 6; i++) {
      await act(async () => {
        await Promise.resolve();
      });
    }
  };
  const longPress = (el: Element) => {
    down(el);
    wait(STICKY_HOLD_MS + 50);
    up(el);
  };
  const fx = () => btn("FX / Output");
  const sample = () => btn("Sample / Chop");
  const shift = () => btn("Shift modifier");
  const tempo = () => btn("Tempo / Loop");
  const groupBtn = (g: string) => btn(`Select group ${g}`);
  /** Requests to Studio's server / a unit that could write to it (P6 must send none). */
  const sentCommands = () =>
    fetchMock.mock.calls.map((c) => String(c[0])).filter((u) => /pad|project|upload|assign|sample/i.test(u));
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
  const feedProcessor = (values: number[]) => {
    const proc = fake.ofKind("processor").at(-1) as unknown as { onaudioprocess: (e: unknown) => void };
    proc.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(values) } });
  };

  it("11.1 / 11.2 / A13 FX enters FX mode (lamp, fader = →FX), −/+ selects the effect, no BPM change", () => {
    const synth = getBrowserSynth();
    const setFx = vi.spyOn(synth, "setFx");
    render(<Ep133Unit />);
    tap(fx());
    expect(screen.getByText(/FX mode: delay/)).toBeInTheDocument();
    tap(btn("Plus"));
    expect(setFx).toHaveBeenLastCalledWith("reverb", 50, 50);
    expect(useEditorStore.getState().model?.bpm).toBe(emptyModel().bpm);
    expect(screen.getAllByText("→FX").length).toBeGreaterThan(0);
    expect(useStudioStore.getState().view).toBe("beat");
  });

  it("11.4 / A14 sticky FX + pad = punch-in while the pad is down (local FX only)", () => {
    const synth = getBrowserSynth();
    const punch = vi.spyOn(synth, "setPunchFx");
    render(<Ep133Unit />);
    longPress(fx());
    down(padBtn("1"));
    expect(punch).toHaveBeenLastCalledWith([{ pad: "1", amount: expect.any(Number) }]);
    expect(screen.getByText(/punch-in FX: rP4/)).toBeInTheDocument();
    up(padBtn("1"));
    expect(punch).toHaveBeenLastCalledWith([]);
    tap(fx());
    expect(sentCommands()).toEqual([]);
  });

  it("11.5 sticky FX + GROUP while playing solos the groups; releasing FX ends the solo", () => {
    const synth = getBrowserSynth();
    const solo = vi.spyOn(synth, "setSolo");
    render(<Ep133Unit />);
    startPass();
    longPress(fx());
    tap(groupBtn("A"));
    tap(groupBtn("C"));
    expect(solo).toHaveBeenLastCalledWith(["A", "C"]);
    tap(fx());
    expect(solo).toHaveBeenLastCalledWith([]);
  });

  it("11.6 / 11.7 SHIFT + FX = output (no browser-sound toggle), + = sidechain page", () => {
    const synth = getBrowserSynth();
    const comp = vi.spyOn(synth, "setOutputCompressor");
    render(<Ep133Unit />);
    tap(shift());
    tap(fx());
    expect(comp).toHaveBeenCalled();
    expect(useStudioStore.getState().browserSound).toBe(false);
    expect(screen.getByText(/master compressor/)).toBeInTheDocument();
    tap(btn("Plus"));
    expect(screen.getByText(/^sidechain —/)).toBeInTheDocument();
  });

  it("FX send: the FX-mode fader value reaches the browser synth as the group's send", () => {
    const synth = getBrowserSynth();
    const send = vi.spyOn(synth, "setFxSend");
    render(<Ep133Unit />);
    expect(send).toHaveBeenCalledWith("A", expect.any(Number));
  });

  it("12.1 / 12.2 SAMPLE = sample mode (lamp blinks, view unchanged); hold pad records the mic into a local pad sample", async () => {
    const synth = getBrowserSynth();
    const local = vi.spyOn(synth, "setLocalPadBuffer");
    render(<Ep133Unit />);
    tap(sample());
    expect(useStudioStore.getState().view).toBe("beat");
    expect(sample().dataset.sampleMode).toBe("blink");
    down(padBtn("3"));
    await flush();
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    feedProcessor([0.2, 0.4, 0.1]);
    wait(400);
    up(padBtn("3"));
    await flush();
    expect(local).toHaveBeenCalledWith("A3", expect.objectContaining({ length: 3 }));
    expect(screen.getByText(/local sample saved in this browser/)).toBeInTheDocument();
    expect(sentCommands()).toEqual([]);
  });

  it("12.2 a refused microphone shows a clear message", async () => {
    getUserMedia.mockRejectedValue(new Error("NotAllowed"));
    render(<Ep133Unit />);
    tap(sample());
    down(padBtn("3"));
    await flush();
    expect(screen.getByText(/allow microphone access/)).toBeInTheDocument();
    up(padBtn("3"));
  });

  it("12.3 / 12.5 −/+ picks the source (line-in refused), SHIFT + pad = hands-free until SAMPLE", async () => {
    const synth = getBrowserSynth();
    const local = vi.spyOn(synth, "setLocalPadBuffer");
    render(<Ep133Unit />);
    tap(sample());
    tap(btn("Plus"));
    expect(screen.getByText(/not available in a browser/)).toBeInTheDocument();
    tap(btn("Minus"));
    tap(shift());
    tap(padBtn("5"));
    await flush();
    feedProcessor([0.5, 0.5]);
    expect(local).not.toHaveBeenCalled();
    tap(sample());
    await flush();
    expect(local).toHaveBeenCalledWith("A5", expect.objectContaining({ length: 2 }));
  });

  it("12.7 / A15 SHIFT + SAMPLE = CHOP: GROUP chops the selected pad's local sample over that group", async () => {
    const synth = getBrowserSynth();
    render(<Ep133Unit />);
    // A take on A3 first.
    tap(sample());
    down(padBtn("3"));
    await flush();
    feedProcessor(Array.from({ length: 1200 }, (_, i) => Math.sin(i / 5)));
    wait(400);
    up(padBtn("3"));
    await flush();
    const local = vi.spyOn(synth, "setLocalPadBuffer");
    tap(shift());
    tap(sample());
    expect(screen.getByText(/CHOP A3/)).toBeInTheDocument();
    tap(groupBtn("B"));
    // 12 equal slices of 1200 samples → 100 each on B's pads.
    expect(local).toHaveBeenCalledTimes(12);
    expect(local).toHaveBeenCalledWith("B7", expect.objectContaining({ length: 100 }));
    expect(sentCommands()).toEqual([]);
  });

  it("7.6 sticky SAMPLE + TEMPO listens to the mic and sets a matched tempo (approx)", async () => {
    render(<Ep133Unit />);
    longPress(sample());
    tap(sample()); // sticky-release of the first long press is a plain release
    longPress(sample());
    down(tempo());
    await flush();
    expect(getUserMedia).toHaveBeenCalled();
    // 8 s of clicks at 100 BPM (fake context runs at 8 kHz).
    const rate = 8000;
    const data = new Float32Array(rate * 8);
    for (let t = 0; t < data.length; t += (60 / 100) * rate) {
      for (let i = 0; i < 80; i++) data[Math.round(t) + i] = 0.9 * (1 - i / 80);
    }
    feedProcessor(Array.from(data));
    up(tempo());
    await flush();
    expect(useEditorStore.getState().model?.bpm).toBe(100);
    expect(screen.getByText(/tempo match: 100 BPM/)).toBeInTheDocument();
  });
});
