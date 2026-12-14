import type { GroupId, PadKey } from "@ep133/core/device";

export const NORMAL_VELOCITY = 100;
export const ACCENT_VELOCITY = 127;

export type FnControlId =
  | "PLAY"
  | "RECORD"
  | "PLUS"
  | "MINUS"
  | "SHIFT"
  | "ERASE"
  | "MAIN"
  | "SOUND"
  | "TEMPO"
  | "FADER"
  | "KEYS"
  | "TIMING"
  | "SAMPLE"
  | "FX";

/** Panel buttons a key can be bound to, in display order. Values match the buttons' `data-control-id`. */
export const FN_CONTROLS: readonly FnControlId[] = [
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
];

export const PAD_KEYS: readonly PadKey[] = ["7", "8", "9", "4", "5", "6", "1", "2", "3", ".", "0", "Enter"];
export const GROUP_IDS: readonly GroupId[] = ["A", "B", "C", "D"];

/** Stable string id of a bindable action: `pad:7`, `group:A`, `fn:PLAY`. */
export type KeymapActionId = `pad:${PadKey}` | `group:${GroupId}` | `fn:${FnControlId}`;

export const ALL_ACTION_IDS: readonly KeymapActionId[] = [
  ...PAD_KEYS.map((p) => `pad:${p}` as const),
  ...GROUP_IDS.map((g) => `group:${g}` as const),
  ...FN_CONTROLS.map((c) => `fn:${c}` as const),
];

export type AccentModifier = "shift" | "alt";

/**
 * A full key layout: physical key (`KeyboardEvent.code`) → action. One key plays one
 * action; an action may have several keys (the default binds both the numpad and the
 * letter block).
 */
export interface Keymap {
  accent: AccentModifier;
  keys: Readonly<Record<string, KeymapActionId>>;
}

/**
 * Physical-key layout for playing the 12 pads from a computer keyboard.
 *
 * Matching is done on `KeyboardEvent.code` (the physical key), not `key`:
 * - the numeric keypad and the top digit row share `key` values ("1"), so `key`
 *   cannot tell Numpad1 (pad 1) from Digit1 (pad 7);
 * - with NumLock off on Windows the numpad reports `key` "Home"/"End"/…;
 * - with Shift held, `key` turns "1" into "!" — Shift is the accent modifier.
 *
 * The EP-133 pad face is laid out exactly like a numeric keypad, so the numpad
 * maps 1:1. Laptops without one get the left-hand block 1 2 3 / Q W E / A S D / Z X C.
 * Group A–D: the four operator keys above the numpad, or the column right of the letter block.
 * Panel function keys are unbound by default so they never collide with playing.
 */
const NUMPAD_KEYS: Readonly<Record<string, KeymapActionId>> = {
  Numpad7: "pad:7",
  Numpad8: "pad:8",
  Numpad9: "pad:9",
  Numpad4: "pad:4",
  Numpad5: "pad:5",
  Numpad6: "pad:6",
  Numpad1: "pad:1",
  Numpad2: "pad:2",
  Numpad3: "pad:3",
  NumpadDecimal: "pad:.",
  Numpad0: "pad:0",
  NumpadEnter: "pad:Enter",
  NumpadDivide: "group:A",
  NumpadMultiply: "group:B",
  NumpadSubtract: "group:C",
  NumpadAdd: "group:D",
};

const LETTER_KEYS: Readonly<Record<string, KeymapActionId>> = {
  Digit1: "pad:7",
  Digit2: "pad:8",
  Digit3: "pad:9",
  KeyQ: "pad:4",
  KeyW: "pad:5",
  KeyE: "pad:6",
  KeyA: "pad:1",
  KeyS: "pad:2",
  KeyD: "pad:3",
  KeyZ: "pad:.",
  KeyX: "pad:0",
  KeyC: "pad:Enter",
  Digit4: "group:A",
  KeyR: "group:B",
  KeyF: "group:C",
  KeyV: "group:D",
};

/** Numpad + letter block together — the original hard-wired layout. */
export const DEFAULT_KEYMAP: Keymap = { accent: "shift", keys: { ...NUMPAD_KEYS, ...LETTER_KEYS } };
export const NUMPAD_PRESET: Keymap = { accent: "shift", keys: { ...NUMPAD_KEYS } };
export const LETTER_PRESET: Keymap = { accent: "shift", keys: { ...LETTER_KEYS } };

export type PadKeyAction =
  | { kind: "pad"; pad: PadKey; velocity: number }
  | { kind: "group"; group: GroupId }
  | { kind: "fn"; control: FnControlId };

export interface PadKeyEventLike {
  code: string;
  key?: string;
  shiftKey: boolean;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
}

/** Synthetic events (tests, some IMEs) can arrive without `code`; fall back to the letter-block key. */
export function codeOf(event: PadKeyEventLike): string {
  if (event.code) return event.code;
  const key = (event.key ?? "").toLowerCase();
  if (/^[a-z]$/.test(key)) return `Key${key.toUpperCase()}`;
  if (/^[0-9]$/.test(key)) return `Digit${key}`;
  return "";
}

function decodeAction(id: KeymapActionId | undefined): PadKeyAction | null {
  if (!id) return null;
  const sep = id.indexOf(":");
  const kind = id.slice(0, sep);
  const value = id.slice(sep + 1);
  if (kind === "pad") return { kind: "pad", pad: value as PadKey, velocity: NORMAL_VELOCITY };
  if (kind === "group") return { kind: "group", group: value as GroupId };
  if (kind === "fn") return { kind: "fn", control: value as FnControlId };
  return null;
}

export function resolvePadKey(event: PadKeyEventLike, keymap: Keymap = DEFAULT_KEYMAP): PadKeyAction | null {
  const accentAlt = keymap.accent === "alt";
  // Command chords belong to the OS / app shortcuts — except the chosen accent modifier.
  if (event.metaKey || event.ctrlKey || (event.altKey && !accentAlt)) return null;
  const action = decodeAction(keymap.keys[codeOf(event)]);
  if (!action) return null;
  if (action.kind === "pad") {
    const accented = accentAlt ? Boolean(event.altKey) : event.shiftKey;
    return { ...action, velocity: accented ? ACCENT_VELOCITY : NORMAL_VELOCITY };
  }
  return action;
}

/** Pad the given physical key plays, for releasing the pressed-down look on keyup. */
export function padForCode(code: string, keymap: Keymap = DEFAULT_KEYMAP): PadKey | null {
  const action = decodeAction(keymap.keys[code]);
  return action?.kind === "pad" ? action.pad : null;
}

// ---------------------------------------------------------------------------
// Editing helpers (pure — the store persists the result)

export function keysForAction(keymap: Keymap, action: KeymapActionId): string[] {
  return Object.keys(keymap.keys).filter((code) => keymap.keys[code] === action);
}

/** The other action already on `code`, if binding it to `action` would take it away. */
export function bindingConflict(keymap: Keymap, code: string, action: KeymapActionId): KeymapActionId | null {
  const existing = keymap.keys[code];
  return existing && existing !== action ? existing : null;
}

/** Bind `code` to `action`, overwriting whatever was on that key. */
export function bindKey(keymap: Keymap, code: string, action: KeymapActionId): Keymap {
  return { ...keymap, keys: { ...keymap.keys, [code]: action } };
}

export function unbindKey(keymap: Keymap, code: string): Keymap {
  const keys = { ...keymap.keys };
  delete keys[code];
  return { ...keymap, keys };
}

export function clearAction(keymap: Keymap, action: KeymapActionId): Keymap {
  const keys: Record<string, KeymapActionId> = {};
  for (const [code, id] of Object.entries(keymap.keys)) if (id !== action) keys[code] = id;
  return { ...keymap, keys };
}

/** Keys owned by the app-wide shortcuts (play/stop, log, guide, close) — never bindable. */
export const RESERVED_CODES: ReadonlySet<string> = new Set(["Space", "KeyL", "Slash", "Escape"]);
const MODIFIER_CODES = new Set([
  "ShiftLeft",
  "ShiftRight",
  "AltLeft",
  "AltRight",
  "ControlLeft",
  "ControlRight",
  "MetaLeft",
  "MetaRight",
  "CapsLock",
  "Fn",
]);

/** Pure modifiers cannot be bound: they are the accent / command keys. */
export function isBindableCode(code: string): boolean {
  return Boolean(code) && !MODIFIER_CODES.has(code) && !RESERVED_CODES.has(code);
}

// ---------------------------------------------------------------------------
// Persistence / import–export

export const KEYMAP_STORAGE_KEY = "koii-studio.keymap";
export const KEYMAP_VERSION = 1;

const ACTION_ID_SET: ReadonlySet<string> = new Set(ALL_ACTION_IDS);

export function serializeKeymap(keymap: Keymap): string {
  return JSON.stringify({ version: KEYMAP_VERSION, accent: keymap.accent, keys: keymap.keys }, null, 2);
}

/** Parse stored / imported JSON. Anything malformed returns null (never throws). */
export function parseKeymap(raw: string | null | undefined): Keymap | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const obj = data as Record<string, unknown>;
  if (obj.version !== KEYMAP_VERSION) return null;
  const accent: AccentModifier = obj.accent === "alt" ? "alt" : "shift";
  if (!obj.keys || typeof obj.keys !== "object" || Array.isArray(obj.keys)) return null;
  const keys: Record<string, KeymapActionId> = {};
  for (const [code, id] of Object.entries(obj.keys as Record<string, unknown>)) {
    if (typeof id === "string" && ACTION_ID_SET.has(id) && isBindableCode(code)) {
      keys[code] = id as KeymapActionId;
    }
  }
  return { accent, keys };
}

// ---------------------------------------------------------------------------
// Readable key names

const NAMED_CODES: Readonly<Record<string, string>> = {
  NumpadDecimal: "Numpad .",
  NumpadEnter: "Numpad Enter",
  NumpadDivide: "Numpad /",
  NumpadMultiply: "Numpad *",
  NumpadSubtract: "Numpad -",
  NumpadAdd: "Numpad +",
  NumpadEqual: "Numpad =",
  Minus: "-",
  Equal: "=",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Comma: ",",
  Period: ".",
  Backquote: "`",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
  Backspace: "Backspace",
  Enter: "Enter",
  Tab: "Tab",
  IntlBackslash: "\\",
};

export function keyLabel(code: string): string {
  if (NAMED_CODES[code]) return NAMED_CODES[code];
  let m = /^Numpad(\d)$/.exec(code);
  if (m) return `Numpad ${m[1]}`;
  m = /^Key([A-Z])$/.exec(code);
  if (m) return m[1] ?? code;
  m = /^Digit(\d)$/.exec(code);
  if (m) return m[1] ?? code;
  return code;
}

/** `<input type>` values that take typed characters; every other input type (range, checkbox, button…) does not. */
const TEXT_INPUT_TYPES = new Set([
  "",
  "text",
  "search",
  "email",
  "url",
  "tel",
  "password",
  "number",
  "date",
  "time",
  "datetime-local",
  "month",
  "week",
]);

/**
 * True when a key event is aimed at something the user is typing into, so it must not play pads.
 *
 * Only text entry counts. A slider or checkbox keeps focus after it is clicked, and treating it
 * as editable left the keyboard pads silent until the user clicked elsewhere. Sliders use the
 * arrow / Home / End / Page keys, none of which play pads, so they still work.
 */
export function isTextEntryTarget(target: EventTarget | null): boolean {
  if (typeof HTMLElement === "undefined" || !(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true;
  if (target instanceof HTMLInputElement)
    return TEXT_INPUT_TYPES.has((target.getAttribute("type") ?? "").toLowerCase());
  return false;
}
