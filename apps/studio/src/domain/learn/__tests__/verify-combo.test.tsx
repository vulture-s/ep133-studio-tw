import "@testing-library/jest-dom/vitest";
import { emptyModel, modelToText } from "@ep133/core/model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Ep133Unit, resetSessionKeys, STICKY_HOLD_MS } from "@/components/beat/Ep133Unit";
import { useKeymapStore } from "@/components/beat/keymap-store";
import type { PanelGesture } from "@/components/beat/panel/panel-gesture";
import { panelGestureOf } from "@/components/beat/panel/panel-gesture";
import { initialPanelState } from "@/components/beat/panel/panel-machine";
import { CHAPTER_OVERLAYS } from "@/domain/learn/chapter-overlays";
import type { VerificationRule } from "@/domain/learn/types";
import { createVerificationEvaluator, type VerificationSnapshot } from "@/domain/learn/verify-engine";
import { useDeviceStore } from "@/stores/device-store";
import { useEditorStore } from "@/stores/editor-store";
import { useI18nStore } from "@/stores/i18n-store";
import { usePadsStore } from "@/stores/pads-store";
import { useStudioStore } from "@/stores/studio-store";

const SNAP: VerificationSnapshot = {
  project: 1,
  group: "A",
  selectedPad: "A.",
  padSounds: {},
  transportPlaying: false,
  transportBpm: 96,
};

const g = (control: PanelGesture["control"], ...held: PanelGesture["held"]): PanelGesture => ({
  control,
  held,
});

describe("C1 — hold-combo verification (panel_combo / panel_sequence)", () => {
  it("panel_combo needs the press while the hold is held; clicking each key once is not enough", () => {
    const rule: VerificationRule = { kind: "panel_combo", hold: ["KEYS"], press: ["MINUS", "PLUS"] };
    const ev = createVerificationEvaluator(rule, SNAP);
    // The old failure mode: each key clicked once, nothing held.
    ev.onPanelGesture(g("KEYS"));
    ev.onPanelGesture(g("MINUS"));
    expect(ev.onPanelGesture(g("PLUS")).passed).toBe(false);
    // Wrong order: + first, KEYS pressed while + is held.
    expect(ev.onPanelGesture(g("KEYS", "PLUS")).passed).toBe(false);
    // Right: KEYS held while − and + go down.
    expect(ev.onPanelGesture(g("MINUS", "KEYS")).passed).toBe(false);
    expect(ev.onPanelGesture(g("PLUS", "KEYS")).passed).toBe(true);
  });

  it("panel_combo with several holds requires all of them (ERASE + FADER + pad)", () => {
    const ev = createVerificationEvaluator(
      { kind: "panel_combo", hold: ["ERASE", "FADER"], press: ["PAD_4"] },
      SNAP,
    );
    expect(ev.onPanelGesture(g("PAD_4", "ERASE")).passed).toBe(false);
    expect(ev.onPanelGesture(g("PAD_4", "ERASE", "FADER")).passed).toBe(true);
  });

  it("the old virtual_control_action rule ignores gestures (and vice versa)", () => {
    const ev = createVerificationEvaluator({ kind: "virtual_control_action", controls: ["MAIN"] }, SNAP);
    expect(ev.onPanelGesture(g("MAIN")).passed).toBe(false);
    const combo = createVerificationEvaluator(
      { kind: "panel_combo", hold: ["SHIFT"], press: ["MAIN"] },
      SNAP,
    );
    expect(combo.onVirtualControl("SHIFT").passed).toBe(false);
    expect(combo.onVirtualControl("MAIN").passed).toBe(false);
  });

  it("panel_sequence is ordered: RECORD then PLAY", () => {
    const ev = createVerificationEvaluator({ kind: "panel_sequence", steps: ["RECORD", "PLAY"] }, SNAP);
    expect(ev.onPanelGesture(g("PLAY")).passed).toBe(false);
    expect(ev.onPanelGesture(g("RECORD")).passed).toBe(false);
    expect(ev.onPanelGesture(g("PLAY")).passed).toBe(true);
  });

  it("panelGestureOf reports held controls, the SHIFT latch as SHIFT, and nothing for releases", () => {
    const base = initialPanelState();
    const state = {
      ...base,
      shiftLatched: true,
      held: {
        "fn:KEYS": { source: "pointer", combo: false },
        "group:B": { source: "keyboard", combo: false },
      },
    } as typeof base;
    const gesture = panelGestureOf(state, { type: "controlDown", control: "PLUS", source: "click" });
    expect(gesture?.control).toBe("PLUS");
    expect(gesture?.held.sort()).toEqual(["GROUP_B", "KEYS", "SHIFT"]);
    expect(
      panelGestureOf(state, { type: "padDown", pad: "Enter", velocity: 100, source: "click" })?.control,
    ).toBe("PAD_ENTER");
    expect(panelGestureOf(state, { type: "knobGrab", knob: "y" })?.control).toBe("KNOB_Y");
    expect(panelGestureOf(state, { type: "faderGrab" })?.control).toBe("FADER_SLIDER");
    expect(panelGestureOf(state, { type: "controlUp", control: "KEYS" })).toBeNull();
  });

  it("every overlay step that teaches a hold (intent hold + another control) verifies the combo, not clicks", () => {
    const offenders: string[] = [];
    for (const overlay of Object.values(CHAPTER_OVERLAYS)) {
      for (const step of overlay.steps ?? []) {
        const controls = step.controlsOverride ?? [];
        const holds = controls.filter((c) => c.intent === "hold");
        const teachesCombo = holds.length > 0 && controls.length >= 2;
        if (teachesCombo && step.verify?.kind === "virtual_control_action") {
          offenders.push(`${overlay.chapterId} ${step.stepAnchor}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});

class FakeResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

describe("C1 / C2 — tutorial-mode Ep133Unit (one mouse pointer)", () => {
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
    useStudioStore.setState({ server: null, pass: null, playingMark: null, browserSound: false, loop: true });
    usePadsStore.setState({ project: null, pads: {}, deviceSelection: null, loaded: false, loading: false });
    useDeviceStore.setState({ deviceTransport: null });
    const m = emptyModel();
    m.bpm = 100;
    m.grid = "1/16";
    useEditorStore.setState({
      name: "alpha",
      text: modelToText(m),
      model: m,
      pattern: null,
      issues: [],
      warnings: [],
      stale: false,
      keyboardPads: false,
      history: [],
      future: [],
      auditionPad: vi.fn(async () => {}) as unknown as (pad: string, velocity?: number) => Promise<void>,
      auditionPadPitched: vi.fn() as unknown as (label: string, velocity: number, semitones: number) => void,
    });
    useI18nStore.getState().setLocale("en");
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  const btn = (name: string | RegExp) => screen.getByRole("button", { name });
  const padBtn = (key: string) => btn(new RegExp(`Pad A${key}\\b`));
  const down = (el: Element) => fireEvent.pointerDown(el, { button: 0, isPrimary: true, pointerId: 1 });
  const up = (el: Element) => fireEvent.pointerUp(el, { button: 0, isPrimary: true, pointerId: 1 });
  const tap = (el: Element) => {
    down(el);
    up(el);
  };
  const longPress = (el: Element) => {
    down(el);
    act(() => {
      vi.advanceTimersByTime(STICKY_HOLD_MS + 50);
    });
    up(el);
  };

  function renderTutorial(rule: VerificationRule) {
    const ev = createVerificationEvaluator(rule, SNAP);
    render(<Ep133Unit tutorialMode onPanelGesture={(gesture) => ev.onPanelGesture(gesture)} />);
    return ev;
  }

  it("KEYS + −/+ only passes with the mouse sticky hold (long-press KEYS), not with separate clicks", () => {
    const ev = renderTutorial({ kind: "panel_combo", hold: ["KEYS"], press: ["PLUS"] });
    tap(padBtn("5"));
    tap(btn("Keys chromatic mode"));
    tap(btn("Plus"));
    expect(ev.getState().passed).toBe(false);
    longPress(btn("Keys chromatic mode"));
    tap(btn("Plus"));
    expect(ev.getState().passed).toBe(true);
  });

  it("TIMING + pad 4 (note repeat) passes with a sticky TIMING", () => {
    const ev = renderTutorial({ kind: "panel_combo", hold: ["TIMING"], press: ["PAD_4"] });
    tap(btn("Timing / Correct"));
    tap(padBtn("4"));
    expect(ev.getState().passed).toBe(false);
    longPress(btn("Timing / Correct"));
    down(padBtn("4"));
    expect(ev.getState().passed).toBe(true);
    up(padBtn("4"));
  });

  it("C2: tutorial clicks on TEMPO / TIMING / RECORD → + leave loop, grid and BPM alone", () => {
    renderTutorial({ kind: "manual" });
    tap(btn("Tempo / Loop"));
    expect(useStudioStore.getState().loop).toBe(true);
    tap(btn("Timing / Correct"));
    expect(useEditorStore.getState().model?.grid).toBe("1/16");
    tap(btn("Main / Commit"));
    tap(btn("Record step arm"));
    tap(btn("Plus"));
    expect(useEditorStore.getState().model?.bpm).toBe(100);
  });
});
