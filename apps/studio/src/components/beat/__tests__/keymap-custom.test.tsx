import "@testing-library/jest-dom/vitest";
import { emptyModel, modelToText } from "@ep133/core/model";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Ep133Unit } from "@/components/beat/Ep133Unit";
import { KeymapPanel } from "@/components/beat/KeymapPanel";
import { useKeymapStore } from "@/components/beat/keymap-store";
import {
  ACCENT_VELOCITY,
  bindingConflict,
  bindKey,
  DEFAULT_KEYMAP,
  KEYMAP_STORAGE_KEY,
  keyLabel,
  keysForAction,
  LETTER_PRESET,
  NORMAL_VELOCITY,
  NUMPAD_PRESET,
  parseKeymap,
  resolvePadKey,
  serializeKeymap,
} from "@/components/beat/pad-keymap";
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

describe("custom keymap (pure)", () => {
  it("default layout is the original numpad + letter block", () => {
    expect(Object.keys(DEFAULT_KEYMAP.keys)).toHaveLength(32);
    expect(keysForAction(DEFAULT_KEYMAP, "pad:7").sort()).toEqual(["Digit1", "Numpad7"]);
    expect(keysForAction(NUMPAD_PRESET, "pad:7")).toEqual(["Numpad7"]);
    expect(keysForAction(LETTER_PRESET, "group:B")).toEqual(["KeyR"]);
    expect(Object.values(DEFAULT_KEYMAP.keys).some((id) => id.startsWith("fn:"))).toBe(false);
  });

  it("applies an override and leaves the rest of the layout alone", () => {
    const km = bindKey(DEFAULT_KEYMAP, "KeyJ", "pad:5");
    expect(resolvePadKey({ code: "KeyJ", shiftKey: false }, km)).toEqual({
      kind: "pad",
      pad: "5",
      velocity: NORMAL_VELOCITY,
    });
    expect(resolvePadKey({ code: "KeyJ", shiftKey: false })).toBeNull();
    expect(resolvePadKey({ code: "KeyW", shiftKey: false }, km)).toMatchObject({ pad: "5" });
    const fn = bindKey(DEFAULT_KEYMAP, "KeyP", "fn:PLAY");
    expect(resolvePadKey({ code: "KeyP", shiftKey: false }, fn)).toEqual({ kind: "fn", control: "PLAY" });
  });

  it("detects a conflict when a key already plays another action", () => {
    expect(bindingConflict(DEFAULT_KEYMAP, "KeyQ", "fn:RECORD")).toBe("pad:4");
    expect(bindingConflict(DEFAULT_KEYMAP, "KeyQ", "pad:4")).toBeNull();
    expect(bindingConflict(DEFAULT_KEYMAP, "KeyJ", "fn:RECORD")).toBeNull();
  });

  it("uses Alt as accent when chosen, and then Alt no longer blocks", () => {
    const km = { ...DEFAULT_KEYMAP, accent: "alt" as const };
    expect(resolvePadKey({ code: "Numpad5", shiftKey: false, altKey: true }, km)).toMatchObject({
      velocity: ACCENT_VELOCITY,
    });
    expect(resolvePadKey({ code: "Numpad5", shiftKey: true }, km)).toMatchObject({
      velocity: NORMAL_VELOCITY,
    });
    expect(resolvePadKey({ code: "Numpad5", shiftKey: false, altKey: true })).toBeNull();
  });

  it("round-trips through JSON and survives broken input", () => {
    const km = bindKey(NUMPAD_PRESET, "KeyP", "fn:PLAY");
    expect(parseKeymap(serializeKeymap(km))).toEqual(km);
    expect(parseKeymap("{not json")).toBeNull();
    expect(parseKeymap("[]")).toBeNull();
    expect(parseKeymap("null")).toBeNull();
    expect(parseKeymap(JSON.stringify({ version: 99, keys: {} }))).toBeNull();
    expect(parseKeymap(JSON.stringify({ version: 1, keys: "x" }))).toBeNull();
    // Unknown actions and reserved keys are dropped, not fatal.
    expect(
      parseKeymap(JSON.stringify({ version: 1, keys: { KeyQ: "pad:4", KeyK: "fn:NUKE", Space: "fn:PLAY" } })),
    ).toEqual({ accent: "shift", keys: { KeyQ: "pad:4" } });
  });

  it("names keys readably", () => {
    expect(keyLabel("Numpad7")).toBe("Numpad 7");
    expect(keyLabel("NumpadEnter")).toBe("Numpad Enter");
    expect(keyLabel("KeyQ")).toBe("Q");
    expect(keyLabel("Digit4")).toBe("4");
  });
});

describe("custom keymap (in the EP-133 unit)", () => {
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
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("a key bound to + raises the bpm by one per press in TEMPO mode, never on auto-repeat", () => {
    useKeymapStore.getState().setKeymap(bindKey(DEFAULT_KEYMAP, "KeyK", "fn:PLUS"));
    render(<Ep133Unit />);
    fireEvent.click(screen.getByRole("button", { name: "Tempo / Loop" })); // panel parity P1: −/+ = BPM only in TEMPO
    const start = useEditorStore.getState().model?.bpm ?? 0;
    fireEvent.keyDown(window, { code: "KeyK", key: "k" });
    expect(useEditorStore.getState().model?.bpm).toBe(start + 1);
    fireEvent.keyDown(window, { code: "KeyK", key: "k", repeat: true });
    fireEvent.keyDown(window, { code: "KeyK", key: "k" });
    expect(useEditorStore.getState().model?.bpm).toBe(start + 1);
    fireEvent.keyUp(window, { code: "KeyK", key: "k" });
    fireEvent.keyDown(window, { code: "KeyK", key: "k" });
    expect(useEditorStore.getState().model?.bpm).toBe(start + 2);
  });

  it("SHIFT bound to a key latches while held and releases on keyup", () => {
    useKeymapStore.getState().setKeymap(bindKey(DEFAULT_KEYMAP, "KeyG", "fn:SHIFT"));
    render(<Ep133Unit />);
    const shift = screen.getByRole("button", { name: "Shift modifier" });
    expect(shift).toHaveAttribute("aria-pressed", "false");
    fireEvent.keyDown(window, { code: "KeyG", key: "g" });
    expect(shift).toHaveAttribute("aria-pressed", "true");
    fireEvent.keyDown(window, { code: "KeyG", key: "g", repeat: true });
    expect(shift).toHaveAttribute("aria-pressed", "true");
    fireEvent.keyUp(window, { code: "KeyG", key: "g" });
    expect(shift).toHaveAttribute("aria-pressed", "false");
  });

  it("plays a remapped pad and the stored layout survives a reload from storage", () => {
    window.localStorage.setItem(KEYMAP_STORAGE_KEY, serializeKeymap(bindKey(NUMPAD_PRESET, "KeyJ", "pad:5")));
    useKeymapStore.getState().reload();
    render(<Ep133Unit />);
    const pad5 = screen.getByRole("button", { name: /Pad A5/i });
    const pad4 = screen.getByRole("button", { name: /Pad A4/i });
    fireEvent.keyDown(window, { code: "KeyJ", key: "j" });
    expect(pad5).toHaveClass("kbd-down");
    fireEvent.keyUp(window, { code: "KeyJ", key: "j" });
    expect(pad5).not.toHaveClass("kbd-down");
    fireEvent.keyDown(window, { code: "KeyQ", key: "q" }); // letter block not in the numpad preset
    expect(pad4).not.toHaveClass("kbd-down");
    fireEvent.keyUp(window, { code: "KeyQ", key: "q" });
  });

  it("keeps playing pads after a slider was clicked, but not while typing in a text field", () => {
    render(<Ep133Unit />);
    const pad5 = screen.getByRole("button", { name: /Pad A5/i });
    const slider = document.createElement("input");
    slider.type = "range";
    const text = document.createElement("input");
    text.type = "text";
    document.body.append(slider, text);
    // A clicked slider keeps focus, so the key event's target is the slider.
    fireEvent.keyDown(slider, { code: "Numpad5", key: "5" });
    expect(pad5).toHaveClass("kbd-down");
    fireEvent.keyUp(slider, { code: "Numpad5", key: "5" });
    expect(pad5).not.toHaveClass("kbd-down");
    fireEvent.keyDown(text, { code: "Numpad5", key: "5" });
    expect(pad5).not.toHaveClass("kbd-down");
    fireEvent.keyUp(text, { code: "Numpad5", key: "5" });
    slider.remove();
    text.remove();
  });

  it("corrupt storage falls back to the default layout", () => {
    window.localStorage.setItem(KEYMAP_STORAGE_KEY, "{oops");
    useKeymapStore.getState().reload();
    expect(useKeymapStore.getState().keymap).toEqual(DEFAULT_KEYMAP);
  });
});

describe("keymap settings panel", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useKeymapStore.getState().resetKeymap();
    useI18nStore.getState().setLocale("en");
  });
  afterEach(() => cleanup());

  it("records a key, warns on conflict, and overwrites only when confirmed", () => {
    render(<KeymapPanel />);
    const recordRow = screen.getByText("RECORD").closest("li") as HTMLElement;
    fireEvent.click(within(recordRow).getByRole("button", { name: "Record RECORD" }));
    expect(useKeymapStore.getState().capturing).toBe(true);
    fireEvent.keyDown(window, { code: "KeyH", key: "h" });
    expect(useKeymapStore.getState().keymap.keys.KeyH).toBe("fn:RECORD");
    expect(useKeymapStore.getState().capturing).toBe(false);

    // Q plays pad 4 → conflict prompt; cancel keeps it.
    fireEvent.click(within(recordRow).getByRole("button", { name: "Record RECORD" }));
    fireEvent.keyDown(window, { code: "KeyQ", key: "q" });
    const prompt = screen.getByRole("alertdialog");
    expect(prompt).toHaveTextContent("Q is already bound to Pad 4.");
    fireEvent.click(within(prompt).getByRole("button", { name: "Cancel" }));
    expect(useKeymapStore.getState().keymap.keys.KeyQ).toBe("pad:4");

    fireEvent.click(within(recordRow).getByRole("button", { name: "Record RECORD" }));
    fireEvent.keyDown(window, { code: "KeyQ", key: "q" });
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Overwrite" }));
    expect(useKeymapStore.getState().keymap.keys.KeyQ).toBe("fn:RECORD");
    expect(JSON.parse(window.localStorage.getItem(KEYMAP_STORAGE_KEY) ?? "{}").keys.KeyQ).toBe("fn:RECORD");

    // Esc cancels recording without binding.
    fireEvent.click(within(recordRow).getByRole("button", { name: "Record RECORD" }));
    fireEvent.keyDown(window, { code: "Escape", key: "Escape" });
    expect(useKeymapStore.getState().keymap.keys.Escape).toBeUndefined();

    fireEvent.click(screen.getByRole("button", { name: "Restore default" }));
    expect(useKeymapStore.getState().keymap).toEqual(DEFAULT_KEYMAP);
  });

  it("refuses reserved keys and applies presets", () => {
    render(<KeymapPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Record PLAY" }));
    fireEvent.keyDown(window, { code: "Space", key: " " });
    expect(useKeymapStore.getState().keymap.keys.Space).toBeUndefined();
    expect(screen.getByRole("status")).toHaveTextContent("Space is reserved");

    fireEvent.click(screen.getByRole("button", { name: "Letter keys" }));
    expect(useKeymapStore.getState().keymap.keys).toEqual(LETTER_PRESET.keys);
    fireEvent.click(screen.getByRole("button", { name: "Numpad" }));
    expect(useKeymapStore.getState().keymap.keys).toEqual(NUMPAD_PRESET.keys);
  });

  it("importing a broken JSON file does not crash and keeps the layout", async () => {
    render(<KeymapPanel />);
    const input = screen.getByLabelText("Import JSON", { selector: "input" });
    const bad = new File(["{definitely not json"], "keymap.json", { type: "application/json" });
    fireEvent.change(input, { target: { files: [bad] } });
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Couldn't read that file"));
    expect(useKeymapStore.getState().keymap).toEqual(DEFAULT_KEYMAP);
  });
});
