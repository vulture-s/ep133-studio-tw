import {
  GROUPS,
  type GroupId,
  noteName,
  noteToPad,
  PAD_ROWS,
  type PadKey,
  padToNote,
} from "@ep133/core/device";
import { stepsPerBar } from "@ep133/core/model";
import type { Ep133ScreenHandle } from "@ep133/hardware/screen";
import type {
  ControlHighlight,
  HardwareControlId,
  ScreenPreviewOverlay,
} from "@ep133/hardware/tutorial-types";
import { Ep133HardwareUnit, type Ep133PadDescriptor, type PanelPressSource } from "@ep133/hardware/unit";
import { PlainButton } from "@ep133/ui/button";
import { Toggle } from "@ep133/ui/toggle";
import { KeyboardIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getBrowserSynth } from "@/audio/synth-singleton";
import type { Ep133ControlId } from "@/i18n";
import { useDesignerStore } from "@/stores/designer-store";
import { useDeviceStore } from "@/stores/device-store";
import { useEditorStore } from "@/stores/editor-store";
import { useI18n } from "@/stores/i18n-store";
import { devicePadLabel, usePadsStore } from "@/stores/pads-store";
import { computeActiveStep, computePlaybackPosition, realtimeBus } from "@/stores/realtime-bus";
import { useSongStore } from "@/stores/song-store";
import { useStudioStore } from "@/stores/studio-store";
import { KeymapPanel } from "./KeymapPanel";
import { useKeymapStore } from "./keymap-store";
import {
  ACCENT_VELOCITY,
  type FnControlId,
  isTextEntryTarget,
  NORMAL_VELOCITY,
  type PadKeyAction,
  padForCode,
  resolvePadKey,
} from "./pad-keymap";
import {
  automatedParams,
  clearLanes,
  clearStepPoints,
  loadAutomation,
  type PatternAutomation,
  saveAutomation,
  setPoint,
  valuesAt,
} from "./panel/fader-automation";
import { FADER_PARAM_NAMES, FADER_PARAM_PADS, groupMix, PARAM } from "./panel/fader-params";
import { listenMidiKeyboards, midiKeyboardEffect } from "./panel/midi-keyboard";
import { type KeysSettings, keysNote, keysSourceOf, SCALES, settingsOf } from "./panel/p3-rules";
import { assignedParam, faderTarget } from "./panel/p4-rules";
import { applySoundParams, runP5Effect, soundBankView } from "./panel/p5-effects";
import { chopSlice, hasLocalSample, isP6Effect, type P6Io, runP6Effect } from "./panel/p6-effects";
import { fxSelectEffect } from "./panel/p6-rules";
import { type PanelGesture, panelGestureOf } from "./panel/panel-gesture";
import {
  DEFAULT_CONTEXT,
  dispatch as dispatchPanel,
  GRID_CYCLE,
  gridDisplay,
  initialPanelState,
  type KnobBinding,
  type KnobId,
  knobBinding,
  type PanelContext,
  type PanelControl,
  type PanelEffect,
  type PanelEvent,
  type PanelState,
  shiftActive,
  stepDisplay,
} from "./panel/panel-machine";
import {
  barsOf,
  clearPadTrack,
  clearPattern,
  clearStep,
  copyBar,
  copyPadTrack,
  copyPattern,
  duplicateDouble,
  emptyPattern,
  maxBars,
  nudgeHit,
  type PatternClip,
  pasteClip,
  setPatternBars,
  setStepLength,
  setStepVelocity,
  shiftTrack,
  stepLengthOf,
  stepVelocityLevel,
} from "./panel/pattern-ops";
import { loadSoundParams, paramsOf } from "./panel/sound-edit";

const ALIAS_PREFERENCE = [
  "kick",
  "snare",
  "clap",
  "rim",
  "hat",
  "openhat",
  "ride",
  "crash",
  "perc",
  "bass",
  "keys",
];
const MIN_LIT_MS = 95;

/** KEYS key / scale / octave survive the panel being unmounted (近似: per session, not per project). */
let sessionKeys: KeysSettings | null = null;
/** Tests: forget the session's KEYS settings. */
export function resetSessionKeys(): void {
  sessionKeys = null;
}
function initialUnitPanelState(): PanelState {
  // P5: saved sound edits (hold SHIFT + SOUND 2 s) come back from this browser.
  const s = { ...initialPanelState(), soundParams: loadSoundParams() };
  return sessionKeys
    ? { ...s, keysOctave: sessionKeys.octave, keysRoot: sessionKeys.root, keysScale: sessionKeys.scale }
    : s;
}
const METER_DECAY_PER_SECOND = 2.2;

/** Mouse long-press that turns a panel key into a sticky hold (P4 item 0; 推定 400 ms). */
export const STICKY_HOLD_MS = 400;
/** Key-guide entries that get the sticky-hold (近似) hint. */
const STICKY_DOC_IDS: ReadonlySet<string> = new Set([
  "shift",
  "erase",
  "record",
  "fader",
  "keys",
  "timing",
  "main",
  "sound",
  "tempo",
  "sample",
  "fx",
  "group",
]);
/** Function keys a mouse long-press can make sticky (all that take part in "hold X + Y"). */
const STICKY_CONTROLS: ReadonlySet<PanelControl> = new Set<PanelControl>([
  "SHIFT",
  "ERASE",
  "RECORD",
  "FADER",
  "KEYS",
  "TIMING",
  "MAIN",
  "SOUND",
  "TEMPO",
  "SAMPLE",
  "FX",
]);

/** `data-control-id` values of the panel's function keys (everything the machine calls a control). */
const PANEL_CONTROLS: ReadonlySet<string> = new Set<PanelControl>([
  "PLAY",
  "RECORD",
  "PLUS",
  "MINUS",
  "SHIFT",
  "ERASE",
  "MAIN",
  "SOUND",
  "TEMPO",
  "FADER",
  "KEYS",
  "TIMING",
  "SAMPLE",
  "FX",
]);

const PAD_KEY_BY_CONTROL_ID: Record<string, PadKey> = {
  PAD_7: "7",
  PAD_8: "8",
  PAD_9: "9",
  PAD_4: "4",
  PAD_5: "5",
  PAD_6: "6",
  PAD_1: "1",
  PAD_2: "2",
  PAD_3: "3",
  PAD_DOT: ".",
  PAD_0: "0",
  PAD_ENTER: "Enter",
};

/**
 * Pad velocity from a pointer (audit 1.4, 近似): a mouse has no pressure, so computer
 * Shift / Alt + click = accent (127, same as the keyboard pads); a pen / touch screen that
 * reports pressure maps it to 1–127. Otherwise the fixed 100 (the unit's default is no
 * velocity, manual §12.1).
 */
export function pointerVelocity(ev?: {
  shiftKey?: boolean;
  altKey?: boolean;
  pointerType?: string;
  pressure?: number;
}): number {
  if (!ev) return NORMAL_VELOCITY;
  if (ev.shiftKey || ev.altKey) return ACCENT_VELOCITY;
  if (ev.pointerType && ev.pointerType !== "mouse" && ev.pressure && ev.pressure > 0 && ev.pressure !== 0.5) {
    return Math.max(1, Math.min(127, Math.round(ev.pressure * 127)));
  }
  return NORMAL_VELOCITY;
}

function knobLevel(binding: KnobBinding | null): number | null {
  if (!binding) return null;
  const span = binding.max - binding.min || 1;
  return (binding.value - binding.min) / span;
}

function knobTurn(binding: KnobBinding): number {
  const span = binding.max - binding.min || 1;
  return ((binding.value - binding.min) / span) * 270 - 135;
}

function formatStatus(template: string, value: string | undefined): string {
  return template.replace("{v}", value ?? "");
}

function rankAlias(alias: string): number {
  const idx = ALIAS_PREFERENCE.indexOf(alias);
  return idx === -1 ? ALIAS_PREFERENCE.length : idx;
}

interface LitEntry {
  velocity: number;
  kind: "play" | "press";
  since: number;
}

export interface Ep133UnitProps {
  showWorkbenchControls?: boolean;
  tutorialMode?: boolean;
  tutorialHighlights?: readonly ControlHighlight[];
  tutorialScreenPreview?: ScreenPreviewOverlay | null;
  reverseLookupActive?: boolean;
  onTutorialControlClick?: (controlId: HardwareControlId) => void;
  /**
   * Every press on the panel with the controls held at that moment (P7, audit C1). The
   * tutorial uses it to check hold-combos (e.g. KEYS held while + is pressed).
   */
  onPanelGesture?: (gesture: PanelGesture) => void;
}

export function Ep133Unit({
  showWorkbenchControls = true,
  tutorialMode = false,
  tutorialHighlights,
  tutorialScreenPreview = null,
  reverseLookupActive = false,
  onTutorialControlClick,
  onPanelGesture,
}: Ep133UnitProps) {
  const { messages, isBeginner } = useI18n();
  const [group, setGroup] = useState<GroupId>("A");
  const [volume, setVolume] = useState(82);
  const [draggingCtrl, setDraggingCtrl] = useState<"volume" | "x" | "y" | "fader" | null>(null);
  // Panel mode / held controls / SHIFT live in the pure panel machine (panel/panel-machine.ts).
  // The ref is the source of truth (several events can land in one tick); the state mirrors it for render.
  const panelRef = useRef<PanelState>(initialUnitPanelState());
  const [panel, setPanel] = useState<PanelState>(panelRef.current);
  const shiftLatched = shiftActive(panel);
  const keysMode = panel.keys;
  const recordArmed = panel.record !== "off";
  // P6: FX mode lives in the machine; the FX key lamp follows it.
  const fxActive = panel.mode.kind === "FX";
  const [inspectedControl, setInspectedControl] = useState<Ep133ControlId | null>(null);

  const kit = useStudioStore((s) => s.server?.kit);
  const connection = useStudioStore((s) => s.server?.connection);
  const hardware = Boolean(connection?.connected && !connection.simulated);
  const livePads = usePadsStore((s) => s.pads);
  const project = usePadsStore((s) => s.project);
  const deviceSelection = usePadsStore((s) => s.deviceSelection);
  const deviceTransport = useDeviceStore((s) => s.deviceTransport);
  const loadingPads = usePadsStore((s) => s.loading);
  const padReadFailed = usePadsStore((s) => s.statusError);
  const loadMap = usePadsStore((s) => s.loadMap);
  const browserSound = useStudioStore((s) => s.browserSound);
  const loop = useStudioStore((s) => s.loop);
  const setLoop = useStudioStore((s) => s.setLoop);
  const pass = useStudioStore((s) => s.pass);
  const setView = useStudioStore((s) => s.setView);
  const playWhat = useStudioStore((s) => s.playWhat);
  const stopPlayback = useStudioStore((s) => s.stopPlayback);

  const bpm = useEditorStore((s) => s.model?.bpm ?? 96);
  const swing = useEditorStore((s) => s.model?.swing ?? 50);
  const grid = useEditorStore((s) => s.model?.grid ?? "1/16");
  const highlightedPad = useEditorStore((s) => s.highlightedPad);
  const setHighlightedPad = useEditorStore((s) => s.setHighlightedPad);
  const keyboardPads = useEditorStore((s) => s.keyboardPads);
  const toggleKeyboardPads = useEditorStore((s) => s.toggleKeyboardPads);
  const keymap = useKeymapStore((s) => s.keymap);
  const [keymapOpen, setKeymapOpen] = useState(false);
  const unitRootRef = useRef<HTMLDivElement | null>(null);
  const editModel = useEditorStore((s) => s.editModel);
  const auditionPad = useEditorStore((s) => s.auditionPad);
  const auditionPadLocal = useEditorStore((s) => s.auditionPadLocal);
  const recordPadHit = useEditorStore((s) => s.recordPadHit);
  const savePattern = useEditorStore((s) => s.savePattern);

  // FADER (P4): what the fader moves now and where its cap sits — derived from the machine.
  const faderNow = faderTarget(panel, { ...DEFAULT_CONTEXT, group, fxMode: fxActive });
  const fader = faderNow.value;
  const faderParam = assignedParam(panel, group);
  const faderLegend =
    faderNow.kind === "groupVolume"
      ? `GROUP ${faderNow.groups.join("+")}`
      : faderNow.kind === "fxSend"
        ? "→FX"
        : (FADER_PARAM_NAMES[faderParam] ?? "LEVEL");

  const padLabels = useMemo(() => {
    const out: Record<string, string> = {};
    if (hardware) {
      for (const pad of Object.values(livePads)) {
        out[pad.pad] = devicePadLabel(pad, messages.device);
      }
      return out;
    }
    for (const pad of kit?.pads ?? []) {
      const ranked = [...pad.aliases].sort((a, b) => rankAlias(a) - rankAlias(b) || a.length - b.length);
      const top = ranked[0] ?? pad.project_1_sound;
      if (top) out[pad.pad] = top;
    }
    return out;
  }, [hardware, kit, livePads, messages.device]);

  const screenRef = useRef<Ep133ScreenHandle | null>(null);
  const groupRef = useRef<GroupId>(group);
  groupRef.current = group;
  const padLabelsRef = useRef(padLabels);
  padLabelsRef.current = padLabels;
  const lastDeviceSelectionRef = useRef<typeof deviceSelection>(null);
  const flashTimerRef = useRef<number | null>(null);

  const padRefs = useRef<Partial<Record<PadKey, HTMLButtonElement | null>>>({});
  const padLedRefs = useRef<Partial<Record<PadKey, HTMLSpanElement | null>>>({});
  const groupLedRefs = useRef<Partial<Record<GroupId, HTMLSpanElement | null>>>({});
  const litRef = useRef<Map<string, LitEntry>>(new Map());
  const levelsRef = useRef<Record<GroupId, number>>({ A: 0, B: 0, C: 0, D: 0 });
  const dragOverrideRef = useRef<string | null>(null);
  const knobYTurnRef = useRef<number>(((swing - 50) / 25) * 240 - 120);

  useEffect(() => {
    void hardware;
    void livePads;
    screenRef.current?.setStatusText("");
  }, [hardware, livePads]);

  useEffect(() => {
    if (!hardware) {
      lastDeviceSelectionRef.current = null;
      return;
    }
    if (!deviceSelection || deviceSelection === lastDeviceSelectionRef.current) return;
    lastDeviceSelectionRef.current = deviceSelection;
    setGroup(deviceSelection.group);
    if (deviceSelection.pad) {
      const alias = padLabelsRef.current[deviceSelection.pad];
      screenRef.current?.setStatusText(`${deviceSelection.pad}${alias ? ` ${alias}` : ""}`);
    }
  }, [hardware, deviceSelection]);

  const flashScreen = useCallback((display: string, status: string, holdMs = 700) => {
    dragOverrideRef.current = display;
    screenRef.current?.setDisplay(display);
    screenRef.current?.setStatusText(status);
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      dragOverrideRef.current = null;
      flashTimerRef.current = null;
    }, holdMs);
  }, []);

  const refreshPadClasses = useCallback((activeGroup: GroupId) => {
    for (const row of PAD_ROWS) {
      for (const key of row) {
        const el = padRefs.current[key];
        const ledEl = padLedRefs.current[key];
        const st = litRef.current.get(`${activeGroup}${key}`);
        const isPlay = Boolean(st && st.kind === "play");
        const isPress = Boolean(st && st.kind === "press");
        if (el) {
          el.classList.toggle("lit", isPlay);
          el.classList.toggle("pressed", isPress);
          el.style.setProperty("--level", st ? (0.45 + (0.55 * st.velocity) / 127).toFixed(2) : "0");
        }
        if (ledEl) {
          ledEl.classList.toggle("on", isPlay);
          ledEl.classList.toggle("press", isPress);
        }
      }
    }
  }, []);

  useEffect(() => {
    refreshPadClasses(group);
  }, [group, refreshPadClasses]);

  useEffect(() => {
    const handleNote = (
      note: number,
      channel: number,
      velocity: number,
      on: boolean,
      kind: "play" | "press",
    ) => {
      const pad = noteToPad(note);
      if (!pad || (channel > 1 && kind === "play")) {
        if (on) {
          const name = noteName(note);
          knobYTurnRef.current = -120 + ((channel * 37 + name.length * 23) % 240);
          screenRef.current?.setStatusText(`ch${channel} ${name} · vel ${velocity}`);
          levelsRef.current.B = Math.max(levelsRef.current.B, velocity / 127);
        }
        return;
      }

      if (on) {
        litRef.current.set(pad.label, { velocity, kind, since: performance.now() });
        if (pad.group === groupRef.current) refreshPadClasses(groupRef.current);
        levelsRef.current[pad.group] = Math.max(levelsRef.current[pad.group], velocity / 127);

        screenRef.current?.blinkGroup(pad.group);
        const alias = padLabelsRef.current[pad.label];
        screenRef.current?.setStatusText(`${pad.label}${alias ? ` ${alias}` : ""} · vel ${velocity}`);
      } else {
        const prev = litRef.current.get(pad.label);
        const wait = prev ? Math.max(0, MIN_LIT_MS - (performance.now() - prev.since)) : 0;
        window.setTimeout(() => {
          if (litRef.current.get(pad.label) === prev) {
            litRef.current.delete(pad.label);
            if (pad.group === groupRef.current) refreshPadClasses(groupRef.current);
          }
        }, wait);
      }
    };

    const offNote = realtimeBus.onNote((ev) => handleNote(ev.note, ev.channel, ev.velocity, ev.on, "play"));
    const offDev = realtimeBus.onDeviceNote((ev) =>
      handleNote(ev.note, ev.channel, ev.velocity, ev.on, "press"),
    );
    return () => {
      offNote();
      offDev();
    };
  }, [refreshPadClasses]);

  useEffect(() => {
    let raf = 0;
    let lastTick = performance.now();

    const tick = () => {
      const now = performance.now();
      const fall = ((now - lastTick) / 1000) * METER_DECAY_PER_SECOND;
      lastTick = now;

      for (const g of GROUPS) {
        levelsRef.current[g] = Math.max(0, levelsRef.current[g] - fall);
      }
      screenRef.current?.setGroupLevels(levelsRef.current);

      if (dragOverrideRef.current !== null) {
        screenRef.current?.setDisplay(dragOverrideRef.current);
      } else {
        const activePass = useStudioStore.getState().pass;
        if (activePass) {
          const pos = computePlaybackPosition(activePass, Date.now());
          const stepInBeat = Math.min(
            4,
            (Math.floor((Date.now() / 1000 - activePass.started_at) * (pos.bpm / 60) * 4) % 4) + 1,
          );
          screenRef.current?.setDisplay(`${pos.bar}.${pos.beat}.${Math.max(1, stepInBeat)}`);
        } else {
          const conn = useStudioStore.getState().server?.connection;
          const isHardware = Boolean(conn?.connected && !conn.simulated);
          if (isHardware) {
            const dt = useDeviceStore.getState().deviceTransport;
            if (dt?.bpm != null) {
              screenRef.current?.setDisplay(String(Math.round(dt.bpm)));
            } else {
              const proj = usePadsStore.getState().project;
              screenRef.current?.setDisplay(proj !== null ? `P.${String(proj).padStart(2, "0")}` : "---");
            }
          } else {
            const model = useEditorStore.getState().model;
            const fallbackBpm = model?.bpm;
            if (panelRef.current.mode.kind === "TIMING" && model?.grid) {
              screenRef.current?.setDisplay(gridDisplay(model.grid));
            } else if (panelRef.current.mode.kind === "MAIN" && model) {
              // MAIN while stopped shows the step cursor, BAR.BEAT.STEP (§8.3, §9.2).
              screenRef.current?.setDisplay(stepDisplay(panelRef.current.stepCursor, stepsPerBar(model)));
            } else {
              screenRef.current?.setDisplay(fallbackBpm ? String(Math.round(fallbackBpm)) : "1.1.1");
            }
          }
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const triggerPad = useCallback(
    (fullLabel: string, velocity: number = NORMAL_VELOCITY, device = false) => {
      const midi = padToNote(fullLabel);
      litRef.current.set(fullLabel, { velocity, kind: "play", since: performance.now() });
      refreshPadClasses(groupRef.current);
      if (midi >= 0) {
        levelsRef.current[groupRef.current] = Math.max(levelsRef.current[groupRef.current], 0.85);
        const alias = padLabelsRef.current[fullLabel];
        screenRef.current?.setStatusText(
          `${fullLabel}${alias ? ` ${alias}` : ""} · ${noteName(midi)} (${midi})`,
        );
      }
      window.setTimeout(() => {
        const cur = litRef.current.get(fullLabel);
        if (cur && performance.now() - cur.since >= MIN_LIT_MS) {
          litRef.current.delete(fullLabel);
          refreshPadClasses(groupRef.current);
        }
      }, MIN_LIT_MS + 15);

      // Recording is decided by the panel machine (`writePad` effect), not here.
      // Only the direct pad press (`device`) keeps the pre-existing route: with a unit
      // connected, `auditionPad` sends the `audition` command and the unit plays the note.
      // Every other panel behaviour (note repeat, latch, record-mode pads, timing correct,
      // sampling) plays on the local browser synth only and never reaches the unit.
      if (device) void auditionPad(fullLabel, velocity);
      else auditionPadLocal(fullLabel, velocity);
    },
    [auditionPad, auditionPadLocal, refreshPadClasses],
  );

  // Fader automation of the pattern being edited (P4): a side structure saved in this
  // browser under the pattern name (近似 — Studio's pattern text has no automation).
  const editorName = useEditorStore((s) => s.name);
  const automationRef = useRef<PatternAutomation>(loadAutomation(editorName));
  const automationNameRef = useRef(editorName);
  if (automationNameRef.current !== editorName) {
    automationNameRef.current = editorName;
    automationRef.current = loadAutomation(editorName);
  }
  const updateAutomation = (fn: (a: PatternAutomation) => PatternAutomation) => {
    const next = fn(automationRef.current);
    if (next === automationRef.current) return;
    automationRef.current = next;
    saveAutomation(automationNameRef.current, next);
  };
  const updateAutomationRef = useRef(updateAutomation);
  updateAutomationRef.current = updateAutomation;

  const panelContext = useCallback((): PanelContext => {
    const editor = useEditorStore.getState();
    const model = editor.model;
    const studio = useStudioStore.getState();
    const perBar = model ? stepsPerBar(model) : 16;
    const cursor = panelRef.current.stepCursor;
    return {
      now: performance.now(),
      bpm: model?.bpm ?? 96,
      grid: model?.grid ?? "1/16",
      swing: model?.swing ?? 50,
      playing: Boolean(studio.pass),
      loop: studio.loop,
      steps: model ? barsOf(model) * perBar : 16,
      stepsPerBar: perBar,
      maxBars: model ? maxBars(model) : 99,
      canUndo: editor.history.length > 0,
      group: groupRef.current,
      automatedParams: (g) => automatedParams(automationRef.current, g),
      fxMode: panelRef.current.mode.kind === "FX",
      hasLocalSample,
      chopSlice,
      sounds: soundBankView(),
      deviceConnected: Boolean(studio.server?.connection?.connected && !studio.server.connection.simulated),
      scenes: { count: useSongStore.getState().sections.length },
      playheadStep: studio.pass
        ? (computeActiveStep(studio.pass, editor.text, editor.name) ?? undefined)
        : undefined,
      playModeOf: (label) => paramsOf(panelRef.current.soundParams, label).playMode,
      stepInfo: model
        ? { level: stepVelocityLevel(model, cursor), length: stepLengthOf(model, cursor) }
        : undefined,
    };
  }, []);

  // Pre-existing per-key behaviour the machine hands back as `legacyPress` (later phases
  // replace these one by one with real effects).
  const runLegacyPress = (control: PanelControl, shifted: boolean) => {
    switch (control) {
      case "SOUND":
        if (shifted) {
          if (!tutorialMode) useDesignerStore.getState().setTab("design");
          flashScreen("Edt", "sound designer");
        } else {
          flashScreen("Snd", "sounds view");
        }
        if (!tutorialMode) setView("sounds");
        return;
      case "MAIN":
        if (shifted) {
          if (!tutorialMode) void savePattern();
          flashScreen("Cmt", "commit pattern");
        } else if (!tutorialMode) {
          setView("beat");
        }
        return;
      default:
        return;
    }
  };

  const runPanelEffect = (effect: PanelEffect) => {
    switch (effect.type) {
      case "screen":
        flashScreen(
          effect.display,
          formatStatus(messages.ep133.panel.status[effect.status], effect.value),
          effect.holdMs ?? 700,
        );
        return;
      case "setBpm":
        editModel((draft) => {
          if (draft.bpm === effect.bpm) return false;
          draft.bpm = effect.bpm;
        });
        return;
      case "setSwing":
        editModel((draft) => {
          if (draft.swing === effect.swing) return false;
          draft.swing = effect.swing;
        });
        return;
      case "setGrid":
        editModel((draft) => {
          if (draft.grid === effect.grid) return false;
          draft.grid = effect.grid;
        });
        return;
      case "setLoop":
        setLoop(effect.on);
        return;
      case "auditionPad":
        triggerPad(
          `${effect.group ?? groupRef.current}${effect.pad}`,
          effect.velocity,
          effect.device === true,
        );
        return;
      case "auditionKeys": {
        // KEYS mode: light the pressed key, play the selected sound pitched (local synth only).
        const keyLabel = `${groupRef.current}${effect.key}`;
        litRef.current.set(keyLabel, { velocity: effect.velocity, kind: "play", since: performance.now() });
        refreshPadClasses(groupRef.current);
        window.setTimeout(() => {
          const cur = litRef.current.get(keyLabel);
          if (cur && performance.now() - cur.since >= MIN_LIT_MS) {
            litRef.current.delete(keyLabel);
            refreshPadClasses(groupRef.current);
          }
        }, MIN_LIT_MS + 15);
        levelsRef.current[effect.group] = Math.max(levelsRef.current[effect.group], 0.85);
        // P5 midi page: the root note is where the sound plays at its own pitch (C3 = 60 default).
        const rootShift =
          60 - paramsOf(panelRef.current.soundParams, `${effect.group}${effect.pad}`).rootNote;
        useEditorStore
          .getState()
          .auditionPadPitched(`${effect.group}${effect.pad}`, effect.velocity, effect.semitones + rootShift);
        return;
      }
      case "selectGroup":
        groupRef.current = effect.group;
        setGroup(effect.group);
        return;
      case "legacyPress":
        runLegacyPress(effect.control, effect.shifted);
        return;
      default:
        runP2Effect(effect);
        return;
    }
  };

  // ── P2 effects (record / step / erase / SHIFT+GROUP / timing correct). Pattern edits go
  // through the editor store (undo-able); pad hits play on the local synth only. Note: with a
  // unit connected, `transport` (PLAY / restart, the pre-existing playback path) and the
  // direct pad press (`auditionPad` with `device`) do send notes to the unit.
  const clipboardRef = useRef<PatternClip | null>(null);
  const timersRef = useRef<Map<string, number>>(new Map());
  const padLabel = (pad: PadKey, group?: GroupId) => `${group ?? groupRef.current}${pad}`;
  const runP2Effect = (effect: PanelEffect) => {
    switch (effect.type) {
      case "transport": {
        const studio = useStudioStore.getState();
        if (effect.action === "stop") {
          if (studio.pass) void stopPlayback();
        } else if (effect.action === "restart" && studio.pass) {
          void stopPlayback().then(() => playWhat("pattern"));
        } else if (!studio.pass) {
          void playWhat("pattern");
        }
        return;
      }
      case "metronomeClick": {
        // 近似: a rim click from the browser synth; nothing goes to a connected unit.
        if (!useStudioStore.getState().browserSound || effect.volume <= 0) return;
        try {
          const synth = getBrowserSynth();
          synth.enable();
          synth.trigger("rim", Math.round(((effect.accent ? 127 : 90) * effect.volume) / 100));
        } catch {
          // Audio blocked (autoplay policy / test env): the count-in still runs silently.
        }
        return;
      }
      case "timer": {
        const timers = timersRef.current;
        const prev = timers.get(effect.id);
        if (prev !== undefined) window.clearTimeout(prev);
        timers.set(
          effect.id,
          window.setTimeout(() => {
            timers.delete(effect.id);
            sendPanelRef.current({ type: "timer", id: effect.id });
          }, effect.ms),
        );
        return;
      }
      case "cancelTimer": {
        const prev = timersRef.current.get(effect.id);
        if (prev !== undefined) window.clearTimeout(prev);
        timersRef.current.delete(effect.id);
        return;
      }
      case "writePad":
        recordPadHit(
          padLabel(effect.pad, effect.group),
          effect.velocity,
          effect.step === "playhead" ? undefined : effect.step,
        );
        return;
      case "setLength":
        editModel((draft) => setPatternBars(draft, effect.bars));
        return;
      case "duplicateDouble":
        editModel((draft) => duplicateDouble(draft));
        return;
      case "clearPadTrack":
        editModel((draft) => clearPadTrack(draft, padLabel(effect.pad, effect.group)));
        return;
      case "clearPattern":
        editModel((draft) => clearPattern(draft));
        return;
      case "copy": {
        const model = useEditorStore.getState().model;
        if (!model) return;
        clipboardRef.current =
          effect.scope === "pad" && effect.pad
            ? copyPadTrack(model, padLabel(effect.pad))
            : effect.scope === "pattern"
              ? copyPattern(model)
              : copyBar(model, effect.bar);
        return;
      }
      case "paste": {
        const clip = clipboardRef.current;
        if (!clip) {
          flashScreen(
            "---",
            formatStatus(messages.ep133.panel.status.notYet, `SHIFT+D (${messages.ep133.clipboardEmpty})`),
          );
          return;
        }
        const target = effect.pad ? padLabel(effect.pad) : null;
        editModel((draft) => pasteClip(draft, clip, effect.bar, target));
        return;
      }
      case "undo":
        useEditorStore.getState().undo();
        return;
      case "newPattern":
        editModel((draft) => emptyPattern(draft));
        return;
      case "nudge": {
        let moved: number | null = null;
        editModel((draft) => {
          moved = nudgeHit(draft, padLabel(effect.pad), effect.step, effect.delta);
          return moved !== null;
        });
        const status = messages.ep133.panel.status;
        if (moved === null) flashScreen("---", status.stepEmpty);
        else
          flashScreen(
            effect.delta > 0 ? "+1" : "-1",
            formatStatus(status.nudge, `${effect.pad} ${effect.delta > 0 ? "+1" : "-1"}`),
          );
        return;
      }
      case "stepVelocity":
        editModel((draft) => setStepVelocity(draft, effect.step, effect.level));
        return;
      case "stepLength":
        editModel((draft) => setStepLength(draft, effect.step, effect.length));
        return;
      case "shiftTrack":
        editModel((draft) => shiftTrack(draft, padLabel(effect.pad), effect.delta));
        return;
      case "clearLocalSample":
        // ERASE + SOUND (近似): this browser's pad sample only — the panel recording / chop and
        // a local SOUND pick. Nothing on a unit, no files.
        try {
          const synth = getBrowserSynth();
          synth.setLocalPadBuffer(effect.label, null);
          synth.setPadSample(effect.label, null);
        } catch {
          // Audio unavailable.
        }
        return;
      case "selectPattern": {
        // 近似 (6.5): one shared list of saved patterns; loading only touches the editor.
        const list = useStudioStore.getState().server?.library?.patterns ?? [];
        const status = messages.ep133.panel.status;
        if (list.length === 0) {
          flashScreen("---", status.patternNone);
          return;
        }
        const current = list.findIndex((p) => p.name === useEditorStore.getState().name);
        const delta = effect.delta ?? 0;
        // Not on a saved pattern yet: + starts at the first one, − at the last one.
        const base = current >= 0 ? current : delta > 0 ? -1 : 0;
        const index =
          effect.index !== undefined
            ? effect.index - 1
            : (((base + delta) % list.length) + list.length) % list.length;
        const picked = list[index];
        if (!picked) {
          flashScreen("Err", formatStatus(status.patternNone, ""));
          return;
        }
        useEditorStore.getState().loadPattern(picked.name, picked.text);
        flashScreen(
          `P${String(index + 1).padStart(2, "0")}`,
          formatStatus(status.patternSelected, `${index + 1} ${picked.name}`),
          1200,
        );
        return;
      }
      case "recordAutomation": {
        let step = effect.step;
        if (step === "playhead") {
          const editor = useEditorStore.getState();
          step = computeActiveStep(useStudioStore.getState().pass, editor.text, editor.name) ?? 0;
        }
        const at = step;
        updateAutomation((a) => setPoint(a, effect.group, effect.param, at, effect.value));
        return;
      }
      case "clearAutomation":
        updateAutomation((a) => clearLanes(a, effect.group, effect.params));
        return;
      case "faderHints":
        showFaderHints(effect.pads, effect.current);
        return;
      case "switchProject":
        runP5Effect(effect, panelRef.current);
        panelRef.current = { ...panelRef.current, project: effect.project };
        setPanel(panelRef.current);
        return;
      case "selectScene":
        runP5Effect(effect, panelRef.current);
        panelRef.current = { ...panelRef.current, scene: effect.index };
        setPanel(panelRef.current);
        return;
      default:
        if (isP6Effect(effect)) {
          // P6 (FX / output / sidechain / SAMPLE / CHOP / tempo match): browser audio only.
          runP6Effect(effect, p6IoRef.current);
          return;
        }
        // P5 (SOUND / sound edit / scenes / song): local stores and browser synth only.
        runP5Effect(effect, panelRef.current, { tutorialMode });
        return;
    }
  };
  // Hold FADER (§9.4): pads of automated parameters blink, the assigned one is outlined.
  const showFaderHints = (pads: readonly PadKey[], current: PadKey | null) => {
    for (const key of FADER_PARAM_PADS) {
      const el = padRefs.current[key];
      if (!el) continue;
      const blink = pads.includes(key);
      el.classList.toggle("animate-pulse", blink);
      if (blink) el.dataset.faderAutomation = "true";
      else delete el.dataset.faderAutomation;
      if (key === current) el.dataset.faderCurrent = "true";
      else delete el.dataset.faderCurrent;
    }
  };
  // P6 async results (takes, tempo match) report back through the screen.
  const p6IoRef = useRef<P6Io>({ status: () => {}, setBpm: () => {} });
  p6IoRef.current = {
    status: (key, value, display) =>
      flashScreen(display ?? "---", formatStatus(messages.ep133.panel.status[key], value), 1500),
    setBpm: (bpmValue) =>
      editModel((draft) => {
        if (draft.bpm === bpmValue) return false;
        draft.bpm = bpmValue;
      }),
  };
  // Effects close over the latest render (tutorial mode, record arm, messages…).
  const runEffectsRef = useRef<(effects: PanelEffect[]) => void>(() => {});
  runEffectsRef.current = (effects) => {
    for (const effect of effects) runPanelEffect(effect);
  };

  const onPanelGestureRef = useRef(onPanelGesture);
  onPanelGestureRef.current = onPanelGesture;
  const sendPanel = useCallback(
    (event: PanelEvent) => {
      if (onPanelGestureRef.current) {
        const gesture = panelGestureOf(panelRef.current, event);
        if (gesture) onPanelGestureRef.current(gesture);
      }
      const result = dispatchPanel(panelRef.current, event, panelContext());
      panelRef.current = result.state;
      sessionKeys = settingsOf(result.state);
      setPanel(result.state);
      runEffectsRef.current(result.effects);
    },
    [panelContext],
  );
  const sendPanelRef = useRef(sendPanel);
  sendPanelRef.current = sendPanel;

  // KEYS + external MIDI keyboard (9.7): input only, local audio only, EP-133 ports skipped.
  useEffect(() => {
    if (!keysMode) return;
    return listenMidiKeyboards((data) => {
      const effect = midiKeyboardEffect(panelRef.current, panelContext(), data);
      if (effect) runEffectsRef.current([effect]);
    });
  }, [keysMode, panelContext]);

  // P6: the browser FX starts on the panel's effect; the SAMPLE lamp blinks in sample mode
  // (§10.1) and CHOP is lit while chopping.
  useEffect(() => {
    try {
      runP6Effect(fxSelectEffect(panelRef.current), p6IoRef.current);
    } catch {
      // Audio unavailable.
    }
  }, []);
  const sampleLamp = panel.mode.kind === "SAMPLE" ? "blink" : panel.mode.kind === "CHOP" ? "on" : null;
  useEffect(() => {
    const el = unitRootRef.current?.querySelector<HTMLElement>('[data-control-id="SAMPLE"]');
    if (!el) return;
    el.classList.toggle("animate-pulse", sampleLamp === "blink");
    if (sampleLamp) el.dataset.sampleMode = sampleLamp;
    else delete el.dataset.sampleMode;
  }, [sampleLamp]);

  // P5: saved sound edits reach the browser synth once; the time page stretches to this BPM.
  useEffect(() => {
    for (const [label, params] of Object.entries(panelRef.current.soundParams))
      applySoundParams(label, params);
  }, []);
  useEffect(() => {
    try {
      getBrowserSynth().setProjectBpm(bpm);
    } catch {
      // Audio unavailable.
    }
  }, [bpm]);

  // Playback stopped outside the panel (Beat view stop, a pass that ended): recording ends too.
  useEffect(() => {
    if (!pass && panelRef.current.record === "recording") {
      sendPanelRef.current({ type: "timer", id: "transportStopped" });
    }
  }, [pass]);

  // Window blur releases every held control and stops note repeat (latched too).
  useEffect(() => {
    const onBlur = () => sendPanelRef.current({ type: "releaseAll" });
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const t of timers.values()) window.clearTimeout(t);
      timers.clear();
    };
  }, []);

  // Live erase (hold ERASE + pad while playing) and overwrite recording: clear what the
  // playhead passes (§9.1, §9.6). Polled; each step is handled once per pass.
  useEffect(() => {
    let lastStep: number | null = null;
    const id = window.setInterval(() => {
      const st = panelRef.current;
      const overwrite = st.record === "recording" && st.overwrite;
      const keysSource =
        st.keysEraseLive && st.keysSource ? `${st.keysSource.group}${st.keysSource.pad}` : null;
      if (st.eraseLive.length === 0 && !overwrite && !keysSource) {
        lastStep = null;
        return;
      }
      const studio = useStudioStore.getState();
      const editor = useEditorStore.getState();
      const step = computeActiveStep(studio.pass, editor.text, editor.name);
      if (step === null || step === lastStep) return;
      lastStep = step;
      const pads = st.eraseLive.map((p) => `${groupRef.current}${p}`);
      if (keysSource) pads.push(keysSource);
      editor.editModel((draft) => {
        if (overwrite) return clearStep(draft, step, null);
        let changed = false;
        for (const label of pads) changed = clearStep(draft, step, label) || changed;
        return changed;
      });
    }, 25);
    return () => window.clearInterval(id);
  }, []);

  // FADER → browser sound (P4). Stopped: the machine's fader values. Playing: automated lanes
  // override them step by step (latched); ERASE + FADER while playing deletes the points the
  // playhead passes (§9.6). Local audio only — nothing reaches a unit.
  const pushGroupMixes = useCallback((step: number | null) => {
    const st = panelRef.current;
    const synth = getBrowserSynth();
    for (const g of GROUPS) {
      const base = st.faderValues[g];
      const values = step === null ? base : valuesAt(base, automationRef.current, g, step);
      synth.setGroupMix(g, groupMix(values, st.groupVolume[g]));
      // P6: the →FX value (FADER in FX mode) is the group's send into the browser FX.
      synth.setFxSend(g, values[PARAM.FX] ?? 0);
    }
  }, []);
  useEffect(() => {
    void panel.faderValues;
    void panel.groupVolume;
    if (!useStudioStore.getState().pass) pushGroupMixes(null);
  }, [panel.faderValues, panel.groupVolume, pushGroupMixes]);
  useEffect(() => {
    let lastStep: number | null = null;
    const id = window.setInterval(() => {
      const studio = useStudioStore.getState();
      if (!studio.pass) {
        if (lastStep !== null) pushGroupMixes(null);
        lastStep = null;
        return;
      }
      const editor = useEditorStore.getState();
      const step = computeActiveStep(studio.pass, editor.text, editor.name);
      if (step === null || step === lastStep) return;
      lastStep = step;
      const live = panelRef.current.faderEraseLive;
      if (live) {
        updateAutomationRef.current((a) => clearStepPoints(a, live.group, live.params, step));
      }
      pushGroupMixes(step);
    }, 25);
    return () => window.clearInterval(id);
  }, [pushGroupMixes]);

  // VOLUME knob (1.10 / A22, 推定): master level of the local browser sound.
  useEffect(() => {
    getBrowserSynth().setMasterVolume(volume);
  }, [volume]);

  // A keyboard-bound fn key presses the panel button itself (so tutorial reverse-lookup etc.
  // still see a click); this marks that click as the start of a keyboard hold.
  const keyboardPressRef = useRef<PanelControl | null>(null);

  // ── Mouse sticky hold (P4 item 0, 近似): a mouse has one pointer, so it cannot hold one key
  // and click another. Long-pressing a holdable key (≥ STICKY_HOLD_MS with nothing else
  // pressed) keeps it held after the button comes up; clicks on other keys / pads / knobs /
  // the fader then form combos exactly as if it were still held. Clicking it again or Escape
  // releases it. Ids are `data-control-id`s ("KEYS", "GROUP_A").
  const stickyRef = useRef<Set<string>>(new Set());
  const longPressRef = useRef<Map<string, number | "fired">>(new Map());
  const [stickyIds, setStickyIds] = useState<string[]>([]);
  const syncSticky = useCallback(() => setStickyIds([...stickyRef.current]), []);
  const armLongPress = useCallback((id: string) => {
    const timers = longPressRef.current;
    const prev = timers.get(id);
    if (typeof prev === "number") window.clearTimeout(prev);
    timers.set(
      id,
      window.setTimeout(() => {
        if (longPressRef.current.has(id)) longPressRef.current.set(id, "fired");
      }, STICKY_HOLD_MS),
    );
  }, []);
  const takeLongPress = useCallback((id: string): boolean => {
    const t = longPressRef.current.get(id);
    longPressRef.current.delete(id);
    if (typeof t === "number") window.clearTimeout(t);
    return t === "fired";
  }, []);
  /** Some key / pad / group is down that is not merely a sticky hold. */
  const othersPhysicallyHeld = useCallback((): boolean => {
    for (const id of Object.keys(panelRef.current.held)) {
      const sticky = id.startsWith("fn:")
        ? id.slice(3)
        : id.startsWith("group:")
          ? `GROUP_${id.slice(6)}`
          : null;
      if (!sticky || !stickyRef.current.has(sticky)) return true;
    }
    return false;
  }, []);
  /** Ends a sticky hold (click on the key again / Escape). */
  const releaseSticky = useCallback(
    (id: string) => {
      if (!stickyRef.current.delete(id)) return;
      syncSticky();
      if (id.startsWith("GROUP_")) {
        sendPanelRef.current({ type: "groupUp", group: id.slice(6) as GroupId });
      } else {
        sendPanelRef.current({ type: "controlUp", control: id as PanelControl, cancel: true });
      }
    },
    [syncSticky],
  );

  /** Panel key pressed: pointer = held until release; click = one-shot down+up. */
  const pressControl = useCallback(
    (control: PanelControl, source: PanelPressSource = "click") => {
      if (keyboardPressRef.current === control) {
        sendPanel({ type: "controlDown", control, source: "keyboard" });
        return;
      }
      if (source === "pointer") {
        // Pressing a sticky key again only ends the sticky hold (on release).
        if (stickyRef.current.has(control)) return;
        // Pressed while another key is physically down (e.g. keyboard ERASE + mouse FADER): it is
        // the second half of that combo, so a long hold must not leave it sticky afterwards.
        // Keys that are only sticky still stack (sticky ERASE, then long-press FADER).
        const alone = !othersPhysicallyHeld();
        sendPanel({ type: "controlDown", control, source: "pointer" });
        if (alone && STICKY_CONTROLS.has(control)) armLongPress(control);
        return;
      }
      if (stickyRef.current.has(control)) {
        releaseSticky(control);
        return;
      }
      // A stale hold (release never arrived) must not swallow a fresh activation.
      if (panelRef.current.held[`fn:${control}`]) sendPanel({ type: "controlUp", control });
      sendPanel({ type: "controlDown", control, source: "click" });
      sendPanel({ type: "controlUp", control, source: "click" });
    },
    [sendPanel, armLongPress, releaseSticky, othersPhysicallyHeld],
  );

  const pressGroup = useCallback(
    (g: GroupId, source: PanelPressSource = "click") => {
      const id = `GROUP_${g}`;
      if (source === "pointer") {
        if (stickyRef.current.has(id)) return;
        const alone = !othersPhysicallyHeld();
        sendPanel({ type: "groupDown", group: g, source: "pointer" });
        if (alone) armLongPress(id);
        return;
      }
      if (stickyRef.current.has(id)) {
        releaseSticky(id);
        return;
      }
      if (panelRef.current.held[`group:${g}`]) sendPanel({ type: "groupUp", group: g });
      sendPanel({ type: "groupDown", group: g, source: "click" });
      sendPanel({ type: "groupUp", group: g });
    },
    [sendPanel, armLongPress, releaseSticky, othersPhysicallyHeld],
  );

  /** Pointer up on a key held by the pointer: release, start a sticky hold, or end one. */
  const releaseHeldKey = useCallback(
    (id: string, entry: { combo: boolean } | undefined, release: () => void) => {
      const longPress = takeLongPress(id);
      if (stickyRef.current.has(id)) {
        releaseSticky(id);
        return;
      }
      if (!entry) return;
      if (longPress && !entry.combo) {
        stickyRef.current.add(id);
        syncSticky();
        flashScreen(
          "HLd",
          formatStatus(messages.ep133.panel.status.stickyHold, id.replace("GROUP_", "GROUP ")),
          1500,
        );
        return;
      }
      release();
    },
    [takeLongPress, releaseSticky, syncSticky, flashScreen, messages],
  );

  /** Pointer released a held panel key (pointerup / cancel / lost capture). */
  const releasePointer = useCallback(
    (controlId: string) => {
      const held = panelRef.current.held;
      if (PANEL_CONTROLS.has(controlId)) {
        const control = controlId as PanelControl;
        const entry = held[`fn:${control}`];
        if (entry?.source !== "pointer") return;
        releaseHeldKey(controlId, entry, () => sendPanel({ type: "controlUp", control }));
        return;
      }
      if (controlId.startsWith("GROUP_")) {
        const g = controlId.slice(6) as GroupId;
        const entry = held[`group:${g}`];
        if (entry?.source !== "pointer") return;
        releaseHeldKey(controlId, entry, () => sendPanel({ type: "groupUp", group: g }));
        return;
      }
      const pad = PAD_KEY_BY_CONTROL_ID[controlId];
      if (pad && held[`pad:${pad}`]?.source === "pointer") sendPanel({ type: "padUp", pad });
    },
    [sendPanel, releaseHeldKey],
  );

  // Escape ends every sticky hold.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || stickyRef.current.size === 0) return;
      event.preventDefault();
      for (const id of [...stickyRef.current]) releaseSticky(id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [releaseSticky]);

  // Sticky keys stay visually pressed.
  useEffect(() => {
    const root = unitRootRef.current;
    if (!root) return;
    for (const el of root.querySelectorAll<HTMLElement>("[data-sticky-hold]")) {
      if (!stickyIds.includes(el.dataset.controlId ?? "")) {
        delete el.dataset.stickyHold;
        el.style.removeProperty("outline");
        el.style.removeProperty("filter");
      }
    }
    for (const id of stickyIds) {
      const el = root.querySelector<HTMLElement>(`[data-control-id="${id}"]`);
      if (!el) continue;
      el.dataset.stickyHold = "true";
      el.style.outline = "max(2px,0.4cqw) dashed #5394b5";
      el.style.filter = "brightness(0.82)";
    }
  }, [stickyIds]);

  useEffect(() => {
    const timers = longPressRef.current;
    return () => {
      for (const t of timers.values()) if (typeof t === "number") window.clearTimeout(t);
      timers.clear();
    };
  }, []);

  useEffect(() => {
    if (!keyboardPads) return;
    // Physical key → what it did on keydown, so keyup releases the same thing even if the layout changed.
    const held = new Map<string, PadKeyAction>();
    const setKeyDown = (code: string, down: boolean) => {
      const pad = padForCode(code, keymap);
      if (!pad) return;
      padRefs.current[pad]?.classList.toggle("kbd-down", down);
    };
    const controlButton = (control: FnControlId) =>
      unitRootRef.current?.querySelector<HTMLButtonElement>(`button[data-control-id="${control}"]`) ?? null;
    // Key down = the panel key goes down and stays held until keyup (true hold, every fn key).
    // It clicks the panel button itself so tutorial reverse-lookup / step tracking see it too.
    const holdControl = (control: FnControlId) => {
      const button = controlButton(control);
      keyboardPressRef.current = control;
      try {
        if (button) button.click();
        else sendPanel({ type: "controlDown", control, source: "keyboard" });
      } finally {
        keyboardPressRef.current = null;
      }
    };
    const releaseAction = (action: PadKeyAction | undefined) => {
      if (!action) return;
      const panelHeld = panelRef.current.held;
      if (action.kind === "fn") {
        if (panelHeld[`fn:${action.control}`]?.source === "keyboard") {
          sendPanel({ type: "controlUp", control: action.control });
        }
      } else if (action.kind === "group") {
        if (panelHeld[`group:${action.group}`]?.source === "keyboard") {
          sendPanel({ type: "groupUp", group: action.group });
        }
      } else if (panelHeld[`pad:${action.pad}`]?.source === "keyboard") {
        sendPanel({ type: "padUp", pad: action.pad });
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      // A focused control (step cell, slider…) that handled the key wins.
      if (event.defaultPrevented || isTextEntryTarget(event.target)) return;
      if (useKeymapStore.getState().capturing) return;
      const action = resolvePadKey(event, keymap);
      if (!action) return;
      event.preventDefault();
      // Auto-repeat and a key still held from before must not retrigger.
      const heldId = event.code || event.key;
      if (event.repeat || held.has(heldId)) return;
      held.set(heldId, action);
      if (action.kind === "group") {
        sendPanel({ type: "groupDown", group: action.group, source: "keyboard" });
        return;
      }
      if (action.kind === "fn") {
        holdControl(action.control);
        return;
      }
      setKeyDown(event.code, true);
      sendPanel({ type: "padDown", pad: action.pad, velocity: action.velocity, source: "keyboard" });
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const heldId = event.code || event.key;
      const action = held.get(heldId);
      held.delete(heldId);
      setKeyDown(event.code, false);
      releaseAction(action);
    };
    const releaseAll = () => {
      for (const [code, action] of held) {
        setKeyDown(code, false);
        releaseAction(action);
      }
      held.clear();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", releaseAll);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", releaseAll);
      releaseAll();
    };
  }, [keyboardPads, keymap, sendPanel]);

  const beginVerticalDrag = (
    ctrl: "volume" | "x" | "y" | "fader",
    startY: number,
    startVal: number,
    min: number,
    max: number,
    pixelsPerUnit: number,
    onChange: (next: number) => void,
    formatReadout: (val: number) => string,
    fine = false,
  ) => {
    setDraggingCtrl(ctrl);
    if (showWorkbenchControls) {
      setInspectedControl(
        ctrl === "x" ? "knobX" : ctrl === "y" ? "knobY" : ctrl === "fader" ? "faderSlider" : "volume",
      );
    }
    dragOverrideRef.current = formatReadout(startVal);
    screenRef.current?.setDisplay(dragOverrideRef.current);

    const onMove = (ev: PointerEvent) => {
      // Computer Shift, or the panel SHIFT held/latched when the drag began → fine adjust (§4.6).
      const effectivePpu = ev.shiftKey || fine ? pixelsPerUnit * 3 : pixelsPerUnit;
      const delta = Math.round((startY - ev.clientY) / effectivePpu);
      const next = Math.max(min, Math.min(max, startVal + delta));
      onChange(next);
      dragOverrideRef.current = formatReadout(next);
      screenRef.current?.setDisplay(dragOverrideRef.current);
    };

    const onEnd = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
      setDraggingCtrl(null);
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = window.setTimeout(() => {
        dragOverrideRef.current = null;
        flashTimerRef.current = null;
      }, 450);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
  };

  // KEYS mode: every pad shows the note it plays and the selected sound's name (§9.3).
  const keysSource = keysMode ? keysSourceOf(panel, { ...DEFAULT_CONTEXT, group }) : null;
  const keysOctave = panel.keysOctave;
  const keysRoot = panel.keysRoot;
  const keysScale = panel.keysScale;
  const keysSourceLabel = keysSource ? `${keysSource.group}${keysSource.pad}` : null;
  const pads: Ep133PadDescriptor[] = useMemo(() => {
    const out: Ep133PadDescriptor[] = [];
    const settings = { octave: keysOctave, root: keysRoot, scale: keysScale };
    for (const row of PAD_ROWS) {
      for (const key of row) {
        const fullLabel = `${group}${key}`;
        const aliasOf = (label: string) => padLabels[label] ?? (hardware ? messages.device.padUnread : "");
        out.push({
          key,
          fullLabel,
          alias: keysSourceLabel ? aliasOf(keysSourceLabel) || keysSourceLabel : aliasOf(fullLabel),
          midi: keysSourceLabel ? keysNote(settings, key) : padToNote(fullLabel),
          linked: highlightedPad === fullLabel,
          deviceSelected: Boolean(hardware && deviceSelection?.pad === fullLabel),
        });
      }
    }
    return out;
  }, [
    deviceSelection?.pad,
    group,
    hardware,
    highlightedPad,
    messages.device.padUnread,
    padLabels,
    keysSourceLabel,
    keysOctave,
    keysRoot,
    keysScale,
  ]);

  const workbenchPlaying = Boolean(pass);
  const devicePlaying = Boolean(hardware && deviceTransport?.playing);
  const deviceBpm = hardware ? (deviceTransport?.bpm ?? null) : null;
  const playing = workbenchPlaying;
  const connectedUsb = Boolean(connection?.connected && !connection.simulated);
  const panelCtx: PanelContext = {
    now: 0,
    bpm,
    grid,
    swing,
    playing: workbenchPlaying,
    loop,
  };
  const xBinding = knobBinding(panel, panelCtx, "x");
  const yBinding = knobBinding(panel, panelCtx, "y");
  const knobLabel = (b: KnobBinding | null) =>
    b ? `${messages.ep133.panel.knob[b.label]}${b.approx ? ` (${messages.ep133.panel.approx})` : ""}` : "—";
  const knobValue = (b: KnobBinding | null) =>
    b
      ? b.label === "interval"
        ? (GRID_CYCLE[b.value] ?? "")
        : b.label === "key"
          ? (["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"][b.value] ?? "")
          : b.label === "scale"
            ? (SCALES[b.value]?.code ?? "")
            : String(b.value)
      : "";
  const xTurn = xBinding ? knobTurn(xBinding) : undefined;
  const yTurn = draggingCtrl === "y" && yBinding ? knobTurn(yBinding) : knobYTurnRef.current;

  const grabKnob = (knob: KnobId, ev: React.PointerEvent<HTMLButtonElement>) => {
    ev.preventDefault();
    const fine = shiftActive(panelRef.current);
    sendPanel({ type: "knobGrab", knob });
    const binding = knobBinding(panelRef.current, panelContext(), knob);
    if (!binding) {
      flashScreen(
        "---",
        formatStatus(
          messages.ep133.panel.status.notYet,
          `${panelRef.current.mode.kind} ${knob.toUpperCase()}`,
        ),
      );
      return;
    }
    const format = (v: number) =>
      binding.label === "interval" ? gridDisplay(GRID_CYCLE[v] ?? "1/16") : String(v);
    beginVerticalDrag(
      knob,
      ev.clientY,
      binding.value,
      binding.min,
      binding.max,
      binding.pixelsPerUnit,
      (value) => {
        if (knob === "y") knobYTurnRef.current = knobTurn({ ...binding, value });
        sendPanel({ type: "knobSet", knob, value });
      },
      format,
      fine,
    );
  };

  const inspectedDoc = inspectedControl ? messages.ep133.controls[inspectedControl] : null;

  return (
    <div ref={unitRootRef} className="space-y-2 pt-2.5">
      <Ep133HardwareUnit
        group={group}
        bpm={bpm}
        swing={swing}
        volume={volume}
        fader={fader}
        faderTargetLegend={faderLegend}
        knobXTurn={xTurn}
        knobYTurn={yTurn}
        knobXLabel={knobLabel(xBinding)}
        knobYLabel={knobLabel(yBinding)}
        knobXValue={knobValue(xBinding)}
        knobYValue={knobValue(yBinding)}
        loop={loop}
        playing={playing}
        recordArmed={recordArmed}
        shiftLatched={shiftLatched}
        keysMode={keysMode}
        fxActive={fxActive}
        keyboardPads={keyboardPads}
        highlightedPad={highlightedPad}
        pads={pads}
        screenRef={screenRef}
        padRefs={padRefs}
        padLedRefs={padLedRefs}
        groupLedRefs={groupLedRefs}
        screen={{
          activeGroup: group,
          playing: workbenchPlaying || devicePlaying,
          loop: hardware ? workbenchPlaying && loop : loop,
          connected: Boolean(connection?.connected),
          browserSound,
          activeMode:
            panel.mode.kind === "TEMPO"
              ? "tempo"
              : panel.mode.kind === "SOUND" || panel.mode.kind === "SOUND_EDIT"
                ? "sound"
                : hardware
                  ? workbenchPlaying
                    ? "main"
                    : deviceBpm !== null
                      ? "tempo"
                      : null
                  : "main",
          bpmActive:
            panel.mode.kind === "TEMPO" ||
            (hardware ? deviceBpm !== null || workbenchPlaying : workbenchPlaying),
          swingActive: hardware ? draggingCtrl === "y" : draggingCtrl === "y" || swing > 50,
          faderActive: draggingCtrl === "fader",
          dialXActive: draggingCtrl === "x",
          dialYActive: draggingCtrl === "y",
          dialXLevel: draggingCtrl === "x" ? knobLevel(xBinding) : null,
          dialYLevel: draggingCtrl === "y" ? knobLevel(yBinding) : null,
          keysActive: keysMode,
          recordActive: recordArmed,
          fxActive,
          shiftActive: shiftLatched,
          previewOverlay: tutorialScreenPreview,
        }}
        tutorialHighlights={tutorialHighlights}
        reverseLookupActive={reverseLookupActive}
        onTutorialControlClick={onTutorialControlClick}
        controlTitles={{
          sound: messages.ep133.controls.sound.title,
          main: messages.ep133.controls.main.title,
          keys: messages.ep133.controls.keys.title,
          fader: messages.ep133.controls.fader.title,
          shift: messages.ep133.controls.shift.title,
          sample: messages.ep133.controls.sample.title,
          timing: messages.ep133.controls.timing.title,
          fx: messages.ep133.controls.fx.title,
          erase: messages.ep133.controls.erase.title,
          record: messages.ep133.controls.record.title,
          tempo: messages.ep133.controls.tempo.title,
          minus: messages.ep133.controls.minus.title,
          plus: messages.ep133.controls.plus.title,
          play: messages.ep133.controls.play.title,
        }}
        knobDragHint={messages.ep133.knobDragHint}
        onInspectControl={(ctrl) => {
          if (showWorkbenchControls && ctrl) setInspectedControl(ctrl);
        }}
        onHighlightPad={setHighlightedPad}
        onUnitMouseLeave={() => {
          setInspectedControl(null);
          setHighlightedPad(null);
        }}
        onSelectGroup={pressGroup}
        onPadPointerDown={(fullLabel, ev) =>
          sendPanel({
            type: "padDown",
            pad: fullLabel.slice(1) as PadKey,
            velocity: pointerVelocity(ev),
            source: "pointer",
          })
        }
        onPadKeyboardClick={(fullLabel) => {
          const pad = fullLabel.slice(1) as PadKey;
          sendPanel({ type: "padDown", pad, velocity: NORMAL_VELOCITY, source: "click" });
          sendPanel({ type: "padUp", pad });
        }}
        onVolumePointerDown={(ev) => {
          ev.preventDefault();
          beginVerticalDrag(
            "volume",
            ev.clientY,
            volume,
            0,
            100,
            2,
            (v) => {
              setVolume(v);
              screenRef.current?.setStatusText(
                formatStatus(messages.ep133.panel.status.masterVolume, String(v)),
              );
            },
            (v) => String(v),
          );
        }}
        onKnobXPointerDown={(ev) => grabKnob("x", ev)}
        onKnobYPointerDown={(ev) => grabKnob("y", ev)}
        onFaderPointerDown={(ev) => {
          ev.preventDefault();
          // SHIFT held / latched when the drag starts = fine (§9.4).
          const fine = shiftActive(panelRef.current);
          sendPanel({ type: "faderGrab" });
          const start = faderTarget(panelRef.current, panelContext()).value;
          beginVerticalDrag(
            "fader",
            ev.clientY,
            start,
            0,
            100,
            1.2,
            (value) => sendPanel({ type: "faderSet", value }),
            (v) => String(v),
            fine,
          );
        }}
        onFaderStep={(delta) => {
          sendPanel({ type: "faderGrab" });
          const start = faderTarget(panelRef.current, panelContext()).value;
          sendPanel({ type: "faderSet", value: Math.max(0, Math.min(100, start + delta)) });
        }}
        onSoundClick={(src) => pressControl("SOUND", src)}
        onMainClick={(src) => pressControl("MAIN", src)}
        onTempoClick={(src) => pressControl("TEMPO", src)}
        onKeysClick={(src) => pressControl("KEYS", src)}
        onFaderTargetClick={(src) => pressControl("FADER", src)}
        onShiftClick={(src) => pressControl("SHIFT", src)}
        onSampleClick={(src) => pressControl("SAMPLE", src)}
        onTimingClick={(src) => pressControl("TIMING", src)}
        onFxClick={(src) => pressControl("FX", src)}
        onEraseClick={(src) => pressControl("ERASE", src)}
        onMinusClick={(src) => pressControl("MINUS", src)}
        onPlusClick={(src) => pressControl("PLUS", src)}
        onRecordClick={(src) => pressControl("RECORD", src)}
        onPlayClick={(src) => pressControl("PLAY", src)}
        onControlRelease={releasePointer}
      />

      {showWorkbenchControls ? (
        <div className="space-y-2" data-slot="ep133-workbench">
          <div
            data-slot="ep133-status-row"
            className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-0.5 font-mono text-[10px] text-te-muted"
          >
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`rounded-[2px] border px-1.5 py-[1px] font-num text-[8.5px] font-bold tracking-[0.08em] uppercase whitespace-nowrap ${
                  connectedUsb
                    ? "border-[#c84210] bg-te-orange text-[#1c1917]"
                    : "border-[#bcbab5] bg-[#d7d6d1] text-[#5a5957]"
                }`}
              >
                {connectedUsb ? connection?.port || "USB MIDI" : "SIM"}
              </span>
              {hardware
                ? deviceBpm !== null
                  ? `${messages.ep133.hardwareClock} · ${Math.round(deviceBpm)} BPM`
                  : messages.ep133.hardwareSynced
                : messages.ep133.localControls}
            </span>
            {hardware ? (
              <span className="inline-flex items-center gap-1.5">
                <span role="status">
                  {padReadFailed ? messages.device.padReadFailed : messages.device.padSnapshot}
                  {project !== null && !padReadFailed ? ` · P${project}` : ""}
                </span>
                <PlainButton
                  type="button"
                  disabled={loadingPads}
                  className="rounded-[2px] border border-te-ink/35 px-1 py-0.5 text-te-ink disabled:opacity-60"
                  onClick={() => void loadMap()}
                >
                  {loadingPads ? messages.device.reading : messages.device.readEp133}
                </PlainButton>
              </span>
            ) : (
              <span>{messages.device.padAliases}</span>
            )}
          </div>

          <div
            data-slot="ep133-legend-row"
            className="flex flex-wrap items-center gap-2 px-0.5 font-mono text-[10px] text-te-muted"
          >
            <span className="inline-flex items-center gap-1">
              <span className="inline-block size-2.5 rounded-[2px] border border-te-ink/30 bg-te-orange" />
              {messages.ep133.sentHit}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block size-2.5 rounded-[2px] border border-te-ink/30 bg-te-screen-blue" />
              {messages.ep133.devicePad}
            </span>
            {shiftLatched ? (
              <span className="rounded-[2px] bg-te-orange px-1 py-0.5 text-[9px] font-bold text-te-ink">
                {messages.ep133.shiftBadge}
              </span>
            ) : null}
            {keysMode ? (
              <span className="rounded-[2px] border border-te-ink/25 bg-paper-2 px-1 py-0.5 text-[9px] font-bold text-te-ink">
                {messages.ep133.keysBadge}
              </span>
            ) : null}
            {recordArmed ? (
              <span className="rounded-[2px] bg-te-red px-1 py-0.5 text-[9px] font-bold text-paper">
                {messages.ep133.recordBadge}
              </span>
            ) : null}
            {stickyIds.length > 0 ? (
              <span
                data-slot="ep133-sticky-badge"
                title={messages.ep133.stickyHint}
                className="rounded-[2px] border border-dashed border-te-blue bg-paper px-1 py-0.5 text-[9px] font-bold text-te-ink"
              >
                {messages.ep133.stickyBadge}: {stickyIds.map((id) => id.replace("GROUP_", "")).join("+")} (
                {messages.ep133.panel.approx})
              </span>
            ) : null}
            {faderNow.kind !== "param" || faderParam > 0 || draggingCtrl === "fader" ? (
              <span className="rounded-[2px] border border-te-ink/25 bg-paper px-1 py-0.5 text-[9px] font-semibold text-te-ink-2">
                {messages.ep133.faderPrefix}: {faderLegend}
              </span>
            ) : null}

            <Toggle
              pressed={keyboardPads}
              onPressedChange={() => toggleKeyboardPads()}
              aria-label={messages.ep133.kbdPadsAria}
              variant="accent"
              size="2xs"
              className="ml-auto text-[10px] font-semibold"
            >
              <KeyboardIcon className="size-3" aria-hidden="true" />
              {keyboardPads ? messages.ep133.kbdPadsOn : messages.ep133.kbdPads}
            </Toggle>
            <button
              type="button"
              aria-expanded={keymapOpen}
              onClick={() => setKeymapOpen((v) => !v)}
              className="rounded-[2px] border border-te-ink/25 bg-paper px-1.5 py-0.5 text-[10px] font-semibold text-te-ink hover:bg-paper-2"
            >
              {messages.keymap.open}
            </button>
          </div>

          {keymapOpen ? <KeymapPanel onClose={() => setKeymapOpen(false)} /> : null}

          {isBeginner ? (
            // Fixed-height slot: hovering controls swaps the text inside but never
            // pushes the layout below (audit P1: +88 / +56 / −145 px shifts).
            <div
              data-slot="ep133-inspector"
              data-empty={inspectedDoc ? undefined : "true"}
              className="h-[9.5rem] overflow-y-auto rounded-[5px] border border-te-ink/20 bg-paper-2/85 px-2.5 py-2 text-[11px] leading-snug thin-scroll"
            >
              {inspectedDoc ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-te-orange">
                      {messages.ep133.inspectorLabel}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-te-ink">{inspectedDoc.title}</span>
                  </div>
                  <div className="mt-1 space-y-1 text-te-ink-2">
                    <p className="m-0">{inspectedDoc.body}</p>
                    {inspectedDoc.studio ? (
                      <p className="m-0 text-[10px] text-te-ink">
                        <strong className="font-mono">{messages.ep133.studioActionLabel}: </strong>
                        {inspectedDoc.studio}
                      </p>
                    ) : null}
                    {inspectedControl && STICKY_DOC_IDS.has(inspectedControl) ? (
                      <p data-slot="ep133-sticky-hint" className="m-0 text-[10px] text-te-ink-2">
                        {messages.ep133.stickyHint}
                      </p>
                    ) : null}
                    {inspectedDoc.combo ? (
                      <p className="m-0 font-mono text-[10px] text-te-muted">
                        <strong>{messages.ep133.comboLabel}: </strong>
                        {inspectedDoc.combo}
                      </p>
                    ) : null}
                  </div>
                </>
              ) : (
                <p className="m-0 flex h-full items-center justify-center text-center text-te-muted">
                  {messages.auditFixes.inspectorPlaceholder}
                </p>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
