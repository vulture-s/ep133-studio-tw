/**
 * P4 panel rules: FADER (manual §4.5, §9.4, §9.6, §11; whats-new).
 *
 * - The fader moves the group's assigned parameter (default LEVEL = the group's level).
 *   Assignment is per group (`faderAssign`), values are per group per parameter
 *   (`faderValues`); `Ep133Unit` turns them into the browser synth's per-group mix.
 * - Hold FADER + pad = pick the parameter (names / pads 推定, see `fader-params.ts`). A FADER
 *   click alone only shows the current parameter (it no longer cycles). Holding FADER blinks
 *   the pads of parameters that have automation (§9.4 pro-tip).
 * - Hold GROUP + fader = that group's project volume (not automated, §9.4).
 * - FX mode + fader = the group's FX send (the →FX parameter; 推定 that both are the same
 *   value — stored until P6 wires FX).
 * - SHIFT + FADER = reset the fader's virtual position to the default (RES); again = undo
 *   (SET); disabled while playing (whats-new). SHIFT + fader drag = fine (Ep133Unit).
 * - Hold RECORD + fader records automation (per pattern, per group, per parameter); while
 *   stopped it latches to the step cursor (§9.4). Automation itself lives outside the
 *   machine (`fader-automation.ts`); the machine only emits `recordAutomation` /
 *   `clearAutomation`.
 * - ERASE + FADER: stopped, held 2 s → erase all automation of the group (FDR, then DEL);
 *   playing → erase movements as the playhead passes, fader values revert on release;
 *   + pad → only that parameter (§9.6, whats-new).
 *
 * Type-only import of `panel-machine` (no runtime cycle). Nothing here reaches a device.
 */
import type { GroupId, PadKey } from "@ep133/core/device";
import {
  FADER_DEFAULTS,
  FADER_PARAM_CODES,
  FADER_PARAM_NAMES,
  FADER_PARAM_PADS,
  FADER_SUPPORT,
  faderValueText,
  GROUP_VOLUME_DEFAULT,
  PARAM,
  padParam,
} from "./fader-params";
import type {
  HeldId,
  PanelContext,
  PanelControl,
  PanelEffect,
  PanelEvent,
  PanelResult,
  PanelRule,
  PanelState,
  PanelStatusKey,
  RuleEventType,
} from "./panel-machine";

/** ERASE + FADER held this long (stopped) erases the group's automation (§9.4: two seconds). */
export const FADER_ERASE_HOLD_MS = 2000;
/** FDR shows this long before DEL (推定). */
export const FADER_ERASE_DEL_MS = 700;

const rule = <T extends RuleEventType>(r: PanelRule<T>): PanelRule => r as unknown as PanelRule;
const screen = (display: string, status: PanelStatusKey, value?: string, holdMs?: number): PanelEffect => ({
  type: "screen",
  display,
  status,
  value,
  holdMs,
});
const held = (s: PanelState, c: PanelControl) => s.held[`fn:${c}` as HeldId] !== undefined;
const heldGroups = (s: PanelState): GroupId[] =>
  Object.keys(s.held)
    .filter((id) => id.startsWith("group:"))
    .map((id) => id.slice(6) as GroupId);
const groupOf = (ctx: PanelContext): GroupId => ctx.group ?? "A";
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export interface FaderEraseLive {
  group: GroupId;
  /** "all" until a pad narrows it to single parameters. */
  params: readonly number[] | "all";
  /** Fader values when the combo started: restored on release (§9.6). */
  snapshot: readonly number[];
}

export interface FaderReset {
  group: GroupId;
  param: number;
  /** Value before RES (SET puts it back). */
  prev: number;
}

/** What a fader movement changes right now (also the fader cap position `Ep133Unit` draws). */
export type FaderTarget =
  | { kind: "groupVolume"; groups: GroupId[]; value: number }
  | { kind: "fxSend"; group: GroupId; value: number }
  | { kind: "param"; group: GroupId; param: number; value: number };

export function assignedParam(s: PanelState, group: GroupId): number {
  return s.faderAssign[group] ?? PARAM.LEVEL;
}

export function faderValue(s: PanelState, group: GroupId, param: number): number {
  return s.faderValues[group]?.[param] ?? FADER_DEFAULTS[param] ?? 0;
}

export function faderTarget(s: PanelState, ctx: PanelContext): FaderTarget {
  const groups = heldGroups(s);
  if (groups.length > 0) {
    return {
      kind: "groupVolume",
      groups,
      value: s.groupVolume[groups[0] as GroupId] ?? GROUP_VOLUME_DEFAULT,
    };
  }
  const group = groupOf(ctx);
  if (ctx.fxMode || s.mode.kind === "FX") {
    return { kind: "fxSend", group, value: faderValue(s, group, PARAM.FX) };
  }
  const param = assignedParam(s, group);
  return { kind: "param", group, param, value: faderValue(s, group, param) };
}

function withValue(s: PanelState, group: GroupId, param: number, value: number): PanelState {
  const values = [...(s.faderValues[group] ?? FADER_DEFAULTS)];
  values[param] = value;
  return { ...s, faderValues: { ...s.faderValues, [group]: values } };
}

const paramLabel = (group: GroupId, param: number) => `${group} ${FADER_PARAM_NAMES[param] ?? "?"}`;

function valueScreen(group: GroupId, param: number, value: number): PanelEffect {
  const support = FADER_SUPPORT[param] ?? "stored";
  return screen(
    faderValueText(param, value),
    support === "audio" ? "faderValue" : support === "approx" ? "faderValueApprox" : "faderValueStored",
    `${paramLabel(group, param)} ${faderValueText(param, value)}`,
  );
}

/** Hold FADER: blink the pads of automated parameters, highlight the assigned one. */
function hints(s: PanelState, ctx: PanelContext): PanelEffect {
  const group = groupOf(ctx);
  const automated = ctx.automatedParams?.(group) ?? [];
  return {
    type: "faderHints",
    group,
    pads: automated.map((p) => FADER_PARAM_PADS[p]).filter((p): p is PadKey => p !== undefined),
    current: FADER_PARAM_PADS[assignedParam(s, group)] ?? null,
  };
}

/** ERASE + FADER (either order). */
function startErase(s: PanelState, ctx: PanelContext): PanelResult {
  const group = groupOf(ctx);
  if (ctx.playing) {
    const snapshot = s.faderValues[group] ?? FADER_DEFAULTS;
    return {
      state: { ...s, faderEraseLive: { group, params: "all", snapshot } },
      effects: [screen("Ers", "automationErasingLive", group, 900)],
    };
  }
  return {
    state: s,
    effects: [
      { type: "timer", id: "faderErase", ms: FADER_ERASE_HOLD_MS },
      screen("Ers", "automationEraseHold", group, FADER_ERASE_HOLD_MS),
    ],
  };
}

export const P4_RULES: PanelRule[] = [
  // ── FADER key ──
  rule({
    // Press (and hold) FADER: show the group's parameter, blink automated ones (§9.4).
    id: "fader:press",
    on: "controlDown",
    control: "FADER",
    run: (s, _ev, ctx) => {
      const group = groupOf(ctx);
      const param = assignedParam(s, group);
      const automated = ctx.automatedParams?.(group) ?? [];
      const list = automated.map((p) => FADER_PARAM_NAMES[p]).join(" ");
      return {
        state: s,
        effects: [
          screen(
            FADER_PARAM_CODES[param] ?? "---",
            "faderShow",
            `${paramLabel(group, param)}${list ? ` · ${list}` : ""}`,
            1500,
          ),
          hints(s, ctx),
        ],
      };
    },
  }),
  rule({
    // SHIFT + FADER: reset the virtual fader (RES); again = undo (SET); not while playing.
    id: "shift+fader:reset",
    on: "controlDown",
    control: "FADER",
    shift: true,
    run: (s, _ev, ctx) => {
      if (ctx.playing) return { state: s, effects: [screen("---", "faderResetPlaying", undefined, 1200)] };
      const group = groupOf(ctx);
      const param = assignedParam(s, group);
      const current = faderValue(s, group, param);
      const r = s.faderReset;
      if (r && r.group === group && r.param === param) {
        return {
          state: { ...withValue(s, group, param, r.prev), faderReset: null },
          effects: [
            screen("SET", "faderSet", `${paramLabel(group, param)} ${faderValueText(param, r.prev)}`, 1200),
          ],
        };
      }
      const def = FADER_DEFAULTS[param] ?? 0;
      return {
        state: { ...withValue(s, group, param, def), faderReset: { group, param, prev: current } },
        effects: [
          screen("RES", "faderReset", `${paramLabel(group, param)} ${faderValueText(param, def)}`, 1200),
        ],
      };
    },
  }),
  rule({
    id: "erase+fader",
    on: "controlDown",
    control: "FADER",
    held: ["ERASE"],
    run: (s, _ev, ctx) => startErase(s, ctx),
  }),
  rule({
    id: "fader+erase",
    on: "controlDown",
    control: "ERASE",
    held: ["FADER"],
    run: (s, _ev, ctx) => startErase(s, ctx),
  }),
  rule({
    // Hold FADER + pad: the group's fader parameter (§4.5, §9.4). The pad does not sound.
    id: "fader+pad:assign",
    on: "padDown",
    held: ["FADER"],
    run: (s, ev, ctx) => {
      const param = padParam(ev.pad);
      if (param < 0) return { state: s, effects: [] };
      const group = groupOf(ctx);
      const next = { ...s, faderAssign: { ...s.faderAssign, [group]: param } };
      return {
        state: next,
        effects: [
          screen(FADER_PARAM_CODES[param] ?? "---", "faderParamPicked", paramLabel(group, param), 1200),
          hints(next, ctx),
        ],
      };
    },
  }),
  rule({
    // ERASE + FADER + pad: only that parameter's automation (§9.6, whats-new).
    id: "erase+fader+pad",
    on: "padDown",
    held: ["ERASE", "FADER"],
    run: (s, ev, ctx) => {
      const param = padParam(ev.pad);
      if (param < 0) return { state: s, effects: [] };
      const group = groupOf(ctx);
      const live = s.faderEraseLive;
      if (ctx.playing && live) {
        const params = live.params === "all" ? [param] : [...new Set([...live.params, param])];
        return {
          state: { ...s, faderEraseLive: { ...live, params } },
          effects: [screen("Ers", "automationErasingLive", paramLabel(group, param), 900)],
        };
      }
      return {
        state: s,
        effects: [
          { type: "cancelTimer", id: "faderErase" },
          { type: "clearAutomation", group, params: [param] },
          screen("FDR", "automationParamErased", paramLabel(group, param), 1200),
        ],
      };
    },
  }),

  // ── Fader movement ──
  rule({
    id: "fader:set",
    on: "faderSet",
    run: (s, ev, ctx) => {
      const group = groupOf(ctx);
      const param = assignedParam(s, group);
      const value = clamp(Math.round(ev.value), 0, 100);
      return { state: withValue(s, group, param, value), effects: [valueScreen(group, param, value)] };
    },
  }),
  rule({
    // Hold RECORD + fader: record the movement (§9.4, §11). Stopped = latched to the step cursor.
    // In FX mode the fader targets PARAM.FX so RECORD + fader records FX send automation.
    // Priority 200: above fx+fader:send (150), below group+fader:project-volume (300).
    id: "record+fader:automation",
    on: "faderSet",
    held: ["RECORD"],
    priority: 200,
    run: (s, ev, ctx) => {
      const group = groupOf(ctx);
      const inFx = (ctx.fxMode ?? false) || s.mode.kind === "FX";
      const param = inFx ? PARAM.FX : assignedParam(s, group);
      const value = clamp(Math.round(ev.value), 0, 100);
      return {
        state: withValue(s, group, param, value),
        effects: [
          {
            type: "recordAutomation",
            group,
            param,
            value,
            step: ctx.playing ? "playhead" : s.stepCursor,
          },
          screen(
            faderValueText(param, value),
            "automationRecorded",
            `${paramLabel(group, param)} ${faderValueText(param, value)}`,
          ),
        ],
      };
    },
  }),
  rule({
    // FX mode: the fader sets the group's FX send (§11).
    id: "fx+fader:send",
    on: "faderSet",
    when: (s, ctx) => (ctx.fxMode ?? false) || s.mode.kind === "FX",
    priority: 150,
    run: (s, ev, ctx) => {
      const group = groupOf(ctx);
      const value = clamp(Math.round(ev.value), 0, 100);
      return {
        state: withValue(s, group, PARAM.FX, value),
        effects: [screen(String(value), "faderFxSend", `${group} ${value}`)],
      };
    },
  }),
  rule({
    // Hold GROUP + fader: project volume of the held group(s); never automated (§9.4).
    id: "group+fader:project-volume",
    on: "faderSet",
    when: (s) => heldGroups(s).length > 0,
    priority: 300,
    run: (s, ev) => {
      const value = clamp(Math.round(ev.value), 0, 100);
      const groups = heldGroups(s);
      const groupVolume = { ...s.groupVolume };
      for (const g of groups) groupVolume[g] = value;
      return {
        state: { ...s, groupVolume },
        effects: [screen(String(value), "groupVolume", `${groups.join("+")} ${value}`)],
      };
    },
  }),
];

// ─── Timers ───────────────────────────────────────────────────────────────────────────

type TimerHandler = (s: PanelState, id: string, ctx: PanelContext) => PanelResult;

export const P4_TIMERS: Record<string, TimerHandler> = {
  faderErase: (s, _id, ctx) => {
    if (ctx.playing || !held(s, "ERASE") || !held(s, "FADER")) return { state: s, effects: [] };
    const group = groupOf(ctx);
    return {
      state: s,
      effects: [
        { type: "clearAutomation", group, params: "all" },
        screen("FDR", "automationErased", group, FADER_ERASE_DEL_MS),
        { type: "timer", id: "faderEraseDel", ms: FADER_ERASE_DEL_MS },
      ],
    };
  },
  faderEraseDel: (s, _id, ctx) => ({
    state: s,
    effects: [screen("DEL", "automationDeleted", groupOf(ctx), 900)],
  }),
};

// ─── Releases ─────────────────────────────────────────────────────────────────────────

type ReleaseHook = (
  before: PanelState,
  after: PanelState,
  event: PanelEvent,
  ctx: PanelContext,
) => PanelResult;

export const P4_RELEASE_HOOKS: ReleaseHook[] = [
  (_before, s, event, ctx) => {
    if (event.type !== "controlUp" || (event.control !== "FADER" && event.control !== "ERASE")) {
      return { state: s, effects: [] };
    }
    const effects: PanelEffect[] = [{ type: "cancelTimer", id: "faderErase" }];
    if (event.control === "FADER") {
      effects.push({ type: "faderHints", group: groupOf(ctx), pads: [], current: null });
    }
    const live = s.faderEraseLive;
    if (!live) return { state: s, effects };
    // Live erase ends: the fader goes back to where it was when the combo started (§9.6).
    return {
      state: { ...s, faderEraseLive: null, faderValues: { ...s.faderValues, [live.group]: live.snapshot } },
      effects,
    };
  },
];
