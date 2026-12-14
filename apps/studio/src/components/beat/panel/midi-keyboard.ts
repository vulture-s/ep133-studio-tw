/**
 * KEYS mode + an external MIDI keyboard (§9.3, §12.8: "if you want to play one pad
 * transposed across the keyboard then just press KEYS").
 *
 * INPUT ONLY. This module opens Web MIDI without SysEx, never opens an output and never
 * touches an EP-133 port (those belong to the device transport, matched by name and
 * skipped here). Note-ons from any other input play the KEYS sound locally.
 *
 * 推定 (待實機核對): keyboard note N plays the KEYS sound shifted by N − C3 (C3 = the sound's
 * own pitch, the same reference the 12 pads use); key / scale do not bend keyboard notes.
 * 近似: notes from the keyboard are heard but not recorded.
 */

import { KEYS_SAMPLE_ROOT, keysSourceOf } from "./p3-rules";
import type { PanelContext, PanelEffect, PanelState } from "./panel-machine";

/** Same port-name match the device transport uses for the EP-133 itself. */
export const EP133_PORT = /ep[\s–-]*133|k\.o|ko[\s-]*ii|teenage/i;

/** A MIDI message → the KEYS effect it plays, or null (not KEYS mode / not a note-on). */
export function midiKeyboardEffect(
  state: PanelState,
  ctx: PanelContext,
  data: ArrayLike<number>,
): PanelEffect | null {
  if (!state.keys) return null;
  const status = data[0] ?? 0;
  const note = data[1] ?? -1;
  const velocity = data[2] ?? 0;
  if ((status & 0xf0) !== 0x90 || velocity === 0 || note < 0 || note > 127) return null;
  const source = keysSourceOf(state, ctx);
  return {
    type: "auditionKeys",
    group: source.group,
    pad: source.pad,
    key: ".",
    note,
    semitones: note - KEYS_SAMPLE_ROOT,
    velocity,
  };
}

interface MidiInputLike {
  name?: string | null;
  state?: string;
  addEventListener(type: "midimessage", fn: (ev: { data: Uint8Array | null }) => void): void;
  removeEventListener(type: "midimessage", fn: (ev: { data: Uint8Array | null }) => void): void;
}

interface MidiAccessLike {
  inputs: { values(): IterableIterator<MidiInputLike> };
  addEventListener?(type: "statechange", fn: () => void): void;
  removeEventListener?(type: "statechange", fn: () => void): void;
}

/**
 * Listens to every non-EP-133 MIDI input while `active`; returns a stop function.
 * Uses `addEventListener` (never `onmidimessage`) so it can't displace another listener.
 */
export function listenMidiKeyboards(onMessage: (data: Uint8Array) => void): () => void {
  const nav = typeof navigator === "undefined" ? undefined : navigator;
  const request = (
    nav as { requestMIDIAccess?: (o: { sysex: boolean }) => Promise<MidiAccessLike> } | undefined
  )?.requestMIDIAccess;
  if (!request || typeof window === "undefined" || !window.isSecureContext) return () => {};
  let stopped = false;
  let access: MidiAccessLike | null = null;
  const attached = new Set<MidiInputLike>();
  const handler = (ev: { data: Uint8Array | null }) => {
    if (ev.data) onMessage(ev.data);
  };
  const attach = () => {
    if (!access || stopped) return;
    for (const input of access.inputs.values()) {
      if (attached.has(input) || input.state === "disconnected" || EP133_PORT.test(input.name ?? ""))
        continue;
      input.addEventListener("midimessage", handler);
      attached.add(input);
    }
  };
  request
    .call(nav, { sysex: false })
    .then((a) => {
      if (stopped) return;
      access = a;
      attach();
      a.addEventListener?.("statechange", attach);
    })
    .catch(() => {
      // No permission / no Web MIDI: KEYS still works from the pads.
    });
  return () => {
    stopped = true;
    for (const input of attached) input.removeEventListener("midimessage", handler);
    attached.clear();
    access?.removeEventListener?.("statechange", attach);
  };
}
