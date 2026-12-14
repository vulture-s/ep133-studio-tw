import { afterEach, describe, expect, it, vi } from "vitest";
import { listenMidiKeyboards, midiKeyboardEffect } from "../midi-keyboard";
import { DEFAULT_CONTEXT, initialPanelState } from "../panel-machine";

describe("9.7 KEYS + MIDI keyboard (input only)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("a note-on in KEYS mode plays the KEYS sound at that note (C3 = its own pitch); otherwise nothing", () => {
    const keys = {
      ...initialPanelState(),
      keys: true,
      keysSource: { group: "B" as const, pad: "4" as const },
    };
    expect(midiKeyboardEffect(keys, DEFAULT_CONTEXT, [0x92, 60, 90])).toEqual({
      type: "auditionKeys",
      group: "B",
      pad: "4",
      key: ".",
      note: 60,
      semitones: 12,
      velocity: 90,
    });
    expect(midiKeyboardEffect(keys, DEFAULT_CONTEXT, [0x90, 60, 0])).toBeNull(); // note-on vel 0 = off
    expect(midiKeyboardEffect(keys, DEFAULT_CONTEXT, [0x80, 60, 64])).toBeNull();
    expect(midiKeyboardEffect(initialPanelState(), DEFAULT_CONTEXT, [0x90, 60, 90])).toBeNull();
  });

  it("listens without SysEx, skips the EP-133's own port, never uses onmidimessage, detaches on stop", async () => {
    const mk = (name: string) => ({
      name,
      state: "connected",
      onmidimessage: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    const keyboard = mk("USB Keyboard");
    const device = mk("EP-133");
    const teenage = mk("teenage engineering K.O. II port 1");
    const te = mk("Teenage Engineering MIDI");
    const request = vi.fn(async () => ({
      inputs: new Map([
        ["a", keyboard],
        ["b", device],
        ["c", teenage],
        ["d", te],
      ]),
    }));
    vi.stubGlobal("navigator", { requestMIDIAccess: request });
    vi.stubGlobal("isSecureContext", true);
    const got: number[][] = [];
    const stop = listenMidiKeyboards((d) => got.push([...d]));
    await Promise.resolve();
    await Promise.resolve();
    expect(request).toHaveBeenCalledWith({ sysex: false });
    expect(keyboard.addEventListener).toHaveBeenCalledTimes(1);
    expect(device.addEventListener).not.toHaveBeenCalled();
    expect(teenage.addEventListener).not.toHaveBeenCalled();
    expect(te.addEventListener).not.toHaveBeenCalled(); // same filter as the device transport
    expect(keyboard.onmidimessage).toBeNull();
    const handler = keyboard.addEventListener.mock.calls[0]?.[1] as (ev: { data: Uint8Array }) => void;
    handler({ data: new Uint8Array([0x90, 64, 100]) });
    expect(got).toEqual([[0x90, 64, 100]]);
    stop();
    expect(keyboard.removeEventListener).toHaveBeenCalledWith("midimessage", handler);
  });
});
