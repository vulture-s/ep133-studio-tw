/**
 * Observable panel gestures for the tutorial verifier (audit C1, P7).
 *
 * A gesture is one "press" on the panel (a key, pad or group going down, or the start of a
 * knob / fader drag) together with every control that was being held at that moment —
 * physically, by the keyboard, or by the mouse sticky hold (近似). The SHIFT latch counts
 * as SHIFT held, because the machine treats it that way.
 *
 * Pure and type-only on the machine: computed from the state *before* the event is
 * dispatched, so it reports what the user held, not what the rule did with it.
 */
import type { HardwareControlId } from "@ep133/hardware/tutorial-types";
import type { HeldId, PanelEvent, PanelState } from "./panel-machine";

export interface PanelGesture {
  /** The control that went down (or the knob / fader that was grabbed). */
  control: HardwareControlId;
  /** Controls held while it went down (SHIFT latch included as "SHIFT"). */
  held: HardwareControlId[];
}

const PAD_CONTROL: Record<string, HardwareControlId> = {
  ".": "PAD_DOT",
  "0": "PAD_0",
  Enter: "PAD_ENTER",
  "1": "PAD_1",
  "2": "PAD_2",
  "3": "PAD_3",
  "4": "PAD_4",
  "5": "PAD_5",
  "6": "PAD_6",
  "7": "PAD_7",
  "8": "PAD_8",
  "9": "PAD_9",
};

function heldToControl(id: HeldId): HardwareControlId | null {
  if (id.startsWith("fn:")) return id.slice(3) as HardwareControlId;
  if (id.startsWith("group:")) return `GROUP_${id.slice(6)}` as HardwareControlId;
  if (id.startsWith("pad:")) return PAD_CONTROL[id.slice(4)] ?? null;
  return null;
}

function heldControls(state: PanelState, except: HardwareControlId): HardwareControlId[] {
  const out = new Set<HardwareControlId>();
  for (const id of Object.keys(state.held) as HeldId[]) {
    const control = heldToControl(id);
    if (control && control !== except) out.add(control);
  }
  if (state.shiftLatched && except !== "SHIFT") out.add("SHIFT");
  return Array.from(out);
}

/** The gesture an event represents, or null for releases, knob values, timers… */
export function panelGestureOf(state: PanelState, event: PanelEvent): PanelGesture | null {
  let control: HardwareControlId | null = null;
  switch (event.type) {
    case "controlDown":
      control = event.control;
      break;
    case "padDown":
      control = PAD_CONTROL[event.pad] ?? null;
      break;
    case "groupDown":
      control = `GROUP_${event.group}` as HardwareControlId;
      break;
    case "knobGrab":
      control = event.knob === "x" ? "KNOB_X" : "KNOB_Y";
      break;
    case "faderGrab":
      control = "FADER_SLIDER";
      break;
    default:
      return null;
  }
  if (!control) return null;
  return { control, held: heldControls(state, control) };
}
