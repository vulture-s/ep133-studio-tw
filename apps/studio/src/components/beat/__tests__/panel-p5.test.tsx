import "@testing-library/jest-dom/vitest";
import { emptyModel, modelToText } from "@ep133/core/model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SampleCatalog } from "@/audio/sample-catalog";
import { getBrowserSynth } from "@/audio/synth-singleton";
import { Ep133Unit, resetSessionKeys, STICKY_HOLD_MS } from "@/components/beat/Ep133Unit";
import { useKeymapStore } from "@/components/beat/keymap-store";
import { resetP5Effects } from "@/components/beat/panel/p5-effects";
import { SOUND_PARAMS_STORAGE_KEY } from "@/components/beat/panel/sound-edit";
import { useDeviceStore } from "@/stores/device-store";
import { useEditorStore } from "@/stores/editor-store";
import { useI18nStore } from "@/stores/i18n-store";
import { usePadsStore } from "@/stores/pads-store";
import { useSongStore } from "@/stores/song-store";
import { useStudioStore } from "@/stores/studio-store";

class FakeResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const CATALOG: SampleCatalog = {
  version: 1,
  samples: [
    {
      id: "k1",
      name: "Kick One",
      category: "kicks",
      file: "k1.mp3",
      source: "",
      license: "CC0-1.0",
      gain: 1,
      duration: 1,
      tags: [],
    },
    {
      id: "k2",
      name: "Kick Two",
      category: "kicks",
      file: "k2.mp3",
      source: "",
      license: "CC0-1.0",
      gain: 1,
      duration: 1,
      tags: [],
    },
    {
      id: "s1",
      name: "Snare One",
      category: "snares",
      file: "s1.mp3",
      source: "",
      license: "CC0-1.0",
      gain: 1,
      duration: 1,
      tags: [],
    },
  ],
  kits: [
    {
      id: "ep133-default",
      name: "Default",
      nameZh: "預設",
      description: "",
      descriptionZh: "",
      roles: {},
      pads: { "A.": "k1" },
    },
  ],
};

/** P5 through the real Ep133Unit — one mouse pointer, so combos use the sticky hold. */
describe("panel P5 — Ep133Unit integration (SOUND, sound edit, MAIN scenes / projects, LOOP)", () => {
  let pitched: ReturnType<typeof vi.fn>;
  let audition: ReturnType<typeof vi.fn>;
  let fetchMock: ReturnType<typeof vi.fn>;
  let setPadSample: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    resetSessionKeys();
    resetP5Effects();
    useKeymapStore.getState().resetKeymap();
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    if (!Element.prototype.getAnimations) Element.prototype.getAnimations = () => [];
    fetchMock = vi.fn().mockImplementation(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, result: "ok" }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    const synth = getBrowserSynth();
    vi.spyOn(synth, "getCatalog").mockReturnValue(CATALOG);
    synth.resetPadOverrides();
    setPadSample = vi.spyOn(synth, "setPadSample");
    useStudioStore.setState({
      server: null,
      pass: null,
      playingMark: null,
      browserSound: false,
      view: "beat",
    });
    usePadsStore.setState({ project: null, pads: {}, deviceSelection: null, loaded: false, loading: false });
    useDeviceStore.setState({ deviceTransport: null });
    useSongStore.setState({ sections: [], lanes: [], arrangement: "" });
    const m = emptyModel();
    m.tracks.push({ name: "A4", symbols: [..."x...x...x...x..."], notes: "", target: null });
    audition = vi.fn(async () => {});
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
      auditionPadPitched: pitched as unknown as (label: string, velocity: number, semitones: number) => void,
    });
    useI18nStore.getState().setLocale("en");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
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
  const longPress = (el: Element) => {
    down(el);
    wait(STICKY_HOLD_MS + 50);
    up(el);
  };
  const sound = () => btn("Sound / Edit");
  const main = () => btn("Main / Commit");
  const shift = () => btn("Shift modifier");
  /** Requests sent to Studio's server / a unit (none of P5's must be pad / project writes). */
  const sentCommands = () =>
    fetchMock.mock.calls.map((c) => String(c[0])).filter((u) => /pad|project|upload|assign/i.test(u));

  it("5.1 / 5.2 / A4 SOUND enters SOUND mode (view unchanged); pad → + assigns the next local sound", () => {
    render(<Ep133Unit />);
    tap(padBtn("."));
    tap(sound());
    expect(useStudioStore.getState().view).toBe("beat");
    expect(screen.getByText(/SOUND mode/)).toBeInTheDocument();
    tap(padBtn("."));
    expect(pitched).toHaveBeenCalledWith("A.", expect.any(Number), 0);
    tap(btn("Plus"));
    expect(setPadSample).toHaveBeenCalledWith("A.", "k2");
    expect(sentCommands()).toEqual([]);
  });

  it("5.3 sticky SOUND + number pads types the sound number", () => {
    render(<Ep133Unit />);
    tap(padBtn("."));
    longPress(sound());
    tap(padBtn("1"));
    tap(padBtn("0"));
    tap(padBtn("0"));
    tap(sound()); // release the sticky hold → commit
    expect(setPadSample).toHaveBeenCalledWith("A.", "s1");
  });

  it("5.7 / 5.14 SHIFT + SOUND = sound edit; holding it 2 s saves the edit in this browser", () => {
    render(<Ep133Unit />);
    tap(shift());
    longPress(sound());
    wait(2100);
    expect(screen.getByText(/sound edits saved in this browser/)).toBeInTheDocument();
    tap(sound());
    expect(window.localStorage.getItem(SOUND_PARAMS_STORAGE_KEY)).not.toBeNull();
  });

  it("6.3 / A17 sticky MAIN + pad 6 switches to an empty local project slot; MAIN + 1 brings the pattern back", () => {
    render(<Ep133Unit />);
    longPress(main());
    tap(padBtn("6"));
    tap(main());
    expect(useEditorStore.getState().name).toBe("");
    expect(useEditorStore.getState().text).not.toContain("A4");
    expect(audition).not.toHaveBeenCalled();
    longPress(main());
    tap(padBtn("1"));
    tap(main());
    expect(useEditorStore.getState().name).toBe("alpha");
    expect(sentCommands()).toEqual([]);
  });

  it("6.7 SHIFT + MAIN commits: the first scene appears as a Song page section; again duplicates it", () => {
    render(<Ep133Unit />);
    tap(shift());
    tap(main());
    expect(useSongStore.getState().sections.map((s) => s.layers)).toEqual([["alpha"]]);
    tap(shift());
    tap(main());
    expect(useSongStore.getState().sections).toHaveLength(2);
  });

  it("6.7 in tutorial mode SHIFT + MAIN does not save into the local library (like the old path)", () => {
    const save = vi.fn(async () => {});
    useEditorStore.setState({ savePattern: save as unknown as () => Promise<void> });
    const { unmount } = render(<Ep133Unit tutorialMode />);
    tap(shift());
    tap(main());
    expect(save).not.toHaveBeenCalled();
    unmount();
    render(<Ep133Unit />);
    tap(shift());
    tap(main());
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("3.5 sticky ERASE + MAIN held 2 s deletes the scene", () => {
    useSongStore.getState().addSection(["alpha"]);
    useSongStore.getState().addSection(["beta"]);
    render(<Ep133Unit />);
    longPress(btn("Erase / System"));
    down(main());
    wait(2100);
    up(main());
    expect(useSongStore.getState().sections.map((s) => s.layers)).toEqual([["beta"]]);
  });

  it("6.8 / 6.9 sticky MAIN + ENTER opens the song editor; SHIFT + C cuts, SHIFT + D inserts", () => {
    useSongStore.getState().addSection(["alpha"]);
    useSongStore.getState().addSection(["beta"]);
    render(<Ep133Unit />);
    longPress(main());
    tap(padBtn("Enter"));
    tap(main());
    expect(screen.getByText(/song list editor/)).toBeInTheDocument();
    tap(btn("Plus"));
    tap(shift());
    tap(btn("Select group C"));
    expect(useSongStore.getState().sections.map((s) => s.layers)).toEqual([["alpha"]]);
    tap(btn("Minus"));
    tap(shift());
    tap(btn("Select group D"));
    expect(useSongStore.getState().sections.map((s) => s.layers)).toEqual([["beta"], ["alpha"]]);
  });

  it("7.7 / 7.9 SHIFT + sticky TEMPO captures a loop; TEMPO leaves it", () => {
    render(<Ep133Unit />);
    tap(shift());
    longPress(btn("Tempo / Loop"));
    wait(500);
    tap(btn("Tempo / Loop"));
    expect(screen.getByText(/loop .* steps/)).toBeInTheDocument();
    expect(useStudioStore.getState().loop).toBe(true);
    tap(btn("Tempo / Loop"));
    // LOOP left at once: the status no longer shows the loop region.
    expect(screen.queryByText(/loop .* steps/)).toBeNull();
  });
});
