/**
 * SYSTEM mode (SHIFT + ERASE, manual "system settings"): a local menu only.
 *
 * - Type a 3-digit code on the pads, ENTER sets it (e.g. 301 = pad velocity high).
 * - −/+ browse the settings; ENTER opens the highlighted one, −/+ then pick its value,
 *   ENTER sets it; SHIFT + ENTER goes back a page (from the list: leaves SYSTEM).
 *
 * 近似: the chosen values live in this panel's state only. None is applied to Studio and
 * nothing is sent to a connected unit. Codes and names come from the manual's system page;
 * the order of the list and the screen texts are 推定，待實機核對.
 *
 * This module only imports *types* from `panel-machine` (which imports it).
 */

import type { PadKey } from "@ep133/core/device";
import type {
  PanelEffect,
  PanelResult,
  PanelRule,
  PanelState,
  PanelStatusKey,
  RuleEventType,
} from "./panel-machine";

export interface SystemSetting {
  id: string;
  name: string;
  options: ReadonlyArray<{ code: number; label: string }>;
  /** Code chosen when nothing was set (the manual's default; 推定 where it names none). */
  defaultCode: number;
}

const o = (code: number, label: string) => ({ code, label });

/** Codes from the manual's system page. */
export const SYSTEM_SETTINGS: readonly SystemSetting[] = [
  {
    id: "midiClock",
    name: "MIDI clock",
    options: [o(100, "off"), o(101, "in"), o(102, "out")],
    defaultCode: 100,
  },
  {
    id: "midiChannel",
    name: "MIDI channel",
    options: [
      o(110, "all in, out ch 1"),
      ...Array.from({ length: 16 }, (_, i) => o(111 + i, `ch ${i + 1}`)),
      o(127, "sound edit ch only"),
    ],
    defaultCode: 110,
  },
  { id: "midiThru", name: "MIDI thru", options: [o(130, "off"), o(131, "on")], defaultCode: 130 },
  {
    id: "midiReset",
    name: "reset MIDI controllers at stop",
    options: [o(140, "off"), o(141, "on")],
    defaultCode: 140,
  },
  {
    id: "syncIn",
    name: "sync in rate",
    options: [o(200, "1/8"), o(201, "1/16"), o(202, "24 PPQN")],
    defaultCode: 201,
  },
  {
    id: "syncOut",
    name: "sync out rate",
    options: [o(210, "1/8"), o(211, "1/16"), o(212, "24 PPQN")],
    defaultCode: 211,
  },
  {
    id: "velocity",
    name: "pad velocity",
    options: [o(300, "off"), o(301, "high"), o(302, "low")],
    defaultCode: 300,
  },
  { id: "sampleAudition", name: "sample audition", options: [o(310, "on"), o(311, "off")], defaultCode: 310 },
  {
    id: "ledBrightness",
    name: "pad LED brightness",
    options: [o(320, "low"), o(321, "mid"), o(322, "high")],
    defaultCode: 322,
  },
  {
    id: "takeover",
    name: "knob / fader takeover",
    options: [o(330, "scaling"), o(331, "catch")],
    defaultCode: 330,
  },
  {
    id: "metronome",
    name: "metronome",
    options: [o(400, "record + play"), o(401, "record only"), o(402, "count-in only")],
    defaultCode: 401,
  },
  {
    id: "sceneChange",
    name: "scene change timing",
    options: [o(410, "immediately"), o(411, "bar end"), o(412, "pattern end")],
    defaultCode: 410,
  },
  { id: "songLoop", name: "song loop", options: [o(420, "off"), o(421, "on")], defaultCode: 420 },
  {
    id: "playFrom",
    name: "play from",
    options: [o(430, "current bar"), o(431, "pattern start")],
    defaultCode: 430,
  },
  {
    id: "sampleRate",
    name: "sample recording rate",
    options: [o(500, "26.25 kHz"), o(501, "32 kHz"), o(502, "46.875 kHz")],
    defaultCode: 502,
  },
  {
    id: "usbInput",
    name: "USB audio input",
    options: [o(510, "sampler only"), o(511, "sampler + monitoring")],
    defaultCode: 510,
  },
];

export interface SystemState {
  /** Highlighted setting in the list. */
  systemIndex: number;
  /** The highlighted setting is open (−/+ pick its value). */
  systemOpen: boolean;
  /** Digits typed on the pads. */
  systemEntry: string;
  /** Chosen code per setting id (local only, never applied or sent). */
  systemValues: Readonly<Record<string, number>>;
}

export const INITIAL_SYSTEM_STATE: SystemState = {
  systemIndex: 0,
  systemOpen: false,
  systemEntry: "",
  systemValues: {},
};

export function findSystemCode(
  code: number,
): { setting: SystemSetting; index: number; label: string } | null {
  for (let index = 0; index < SYSTEM_SETTINGS.length; index++) {
    const setting = SYSTEM_SETTINGS[index];
    const opt = setting?.options.find((x) => x.code === code);
    if (setting && opt) return { setting, index, label: opt.label };
  }
  return null;
}

export const systemCodeOf = (s: SystemState, setting: SystemSetting): number =>
  s.systemValues[setting.id] ?? setting.defaultCode;

const rule = <T extends RuleEventType>(r: PanelRule<T>): PanelRule => r as unknown as PanelRule;
const screen = (display: string, status: PanelStatusKey, value?: string, holdMs?: number): PanelEffect => ({
  type: "screen",
  display,
  status,
  value,
  holdMs,
});

const DIGITS: ReadonlySet<PadKey> = new Set(["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]);

function describe(s: SystemState, setting: SystemSetting, code = systemCodeOf(s, setting)): string {
  const label = setting.options.find((x) => x.code === code)?.label ?? "";
  return `${setting.name}: ${code} ${label}`;
}

/** The SYSTEM screen for the current list position. */
export function systemScreen(s: PanelState): PanelEffect {
  const setting = SYSTEM_SETTINGS[s.systemIndex] ?? SYSTEM_SETTINGS[0];
  if (!setting) return screen("SYS", "systemMenu");
  return s.systemOpen
    ? screen(String(systemCodeOf(s, setting)), "systemOpen", describe(s, setting))
    : screen(String(systemCodeOf(s, setting)), "systemMenu", describe(s, setting));
}

function step(s: PanelState, delta: number): PanelResult {
  if (s.systemOpen) {
    const setting = SYSTEM_SETTINGS[s.systemIndex];
    if (!setting) return { state: s, effects: [] };
    const i = setting.options.findIndex((x) => x.code === systemCodeOf(s, setting));
    const next = setting.options[Math.max(0, Math.min(setting.options.length - 1, i + delta))];
    if (!next) return { state: s, effects: [] };
    const st = { ...s, systemEntry: "", systemValues: { ...s.systemValues, [setting.id]: next.code } };
    return { state: st, effects: [systemScreen(st)] };
  }
  const n = SYSTEM_SETTINGS.length;
  const st = { ...s, systemEntry: "", systemIndex: (s.systemIndex + delta + n) % n };
  return { state: st, effects: [systemScreen(st)] };
}

export const SYSTEM_RULES: PanelRule[] = [
  rule({
    id: "system:digit",
    on: "padDown",
    mode: "SYSTEM",
    shift: false,
    priority: 30,
    run: (s, ev) => {
      if (!DIGITS.has(ev.pad)) {
        if (ev.pad !== "Enter") return { state: s, effects: [] };
        if (s.systemEntry) {
          const code = Number(s.systemEntry);
          const hit = findSystemCode(code);
          if (!hit) {
            return {
              state: { ...s, systemEntry: "" },
              effects: [screen(s.systemEntry, "systemUnknown", s.systemEntry, 1200)],
            };
          }
          const st = {
            ...s,
            systemEntry: "",
            systemIndex: hit.index,
            systemOpen: false,
            systemValues: { ...s.systemValues, [hit.setting.id]: code },
          };
          return {
            state: st,
            effects: [screen(String(code), "systemSet", describe(st, hit.setting, code), 1500)],
          };
        }
        if (!s.systemOpen) {
          const st = { ...s, systemOpen: true };
          return { state: st, effects: [systemScreen(st)] };
        }
        const setting = SYSTEM_SETTINGS[s.systemIndex];
        const st = { ...s, systemOpen: false };
        return {
          state: st,
          effects: setting
            ? [screen(String(systemCodeOf(s, setting)), "systemSet", describe(s, setting), 1500)]
            : [],
        };
      }
      const entry = `${s.systemEntry}${ev.pad}`.slice(-3);
      return { state: { ...s, systemEntry: entry }, effects: [screen(entry, "systemEntry", entry)] };
    },
  }),
  rule({
    // SHIFT + ENTER: back a page (open setting → list → leave SYSTEM).
    id: "system:shift+enter:back",
    on: "padDown",
    mode: "SYSTEM",
    shift: true,
    priority: 30,
    run: (s, ev) => {
      if (ev.pad !== "Enter") return { state: s, effects: [] };
      if (s.systemEntry || s.systemOpen) {
        const st = { ...s, systemEntry: "", systemOpen: false };
        return { state: st, effects: [systemScreen(st)] };
      }
      return {
        state: { ...s, mode: { kind: "MAIN" } },
        effects: [screen("oFF", "systemLeft", undefined, 900)],
      };
    },
  }),
  rule({
    id: "system:plus",
    on: "controlDown",
    control: "PLUS",
    mode: "SYSTEM",
    priority: 30,
    run: (s) => step(s, 1),
  }),
  rule({
    id: "system:minus",
    on: "controlDown",
    control: "MINUS",
    mode: "SYSTEM",
    priority: 30,
    run: (s) => step(s, -1),
  }),
];
