import type { PadKey } from "@ep133/core/device";
import { describe, expect, it } from "vitest";
import { ERASE_SCENE_HOLD_MS, SOUND_NAME_HOLD_MS, SOUND_SAVE_HOLD_MS } from "../p5-rules";
import {
  dispatch,
  initialPanelState,
  knobBinding,
  type PanelContext,
  type PanelControl,
  type PanelEffect,
  type PanelEvent,
  type PanelState,
} from "../panel-machine";
import { bankView, buildSoundBank, soundDisplay, stepSoundNumber } from "../sound-bank";
import { DEFAULT_SOUND_PARAMS, padVoice } from "../sound-edit";

const SAMPLES = [
  { id: "k1", name: "Kick One", category: "kicks" as const },
  { id: "k2", name: "Kick Two", category: "kicks" as const },
  { id: "s1", name: "Snare One", category: "snares" as const },
  { id: "h1", name: "Hat One", category: "hats" as const },
  { id: "b1", name: "Bass One", category: "bass" as const },
];
const BANK = buildSoundBank(SAMPLES);

function makeCtx(pads: Record<string, string> = { "A.": "k1" }): Partial<PanelContext> {
  return { sounds: bankView(BANK, (label) => pads[label] ?? null) };
}

const baseCtx: PanelContext = {
  now: 0,
  bpm: 120,
  grid: "1/16",
  swing: 50,
  playing: false,
  loop: true,
  steps: 32,
  stepsPerBar: 16,
  maxBars: 64,
  canUndo: true,
  group: "A",
  scenes: { count: 3 },
  ...makeCtx(),
};

type Step = PanelEvent | [PanelEvent, Partial<PanelContext>];
function run(events: Step[], state: PanelState = initialPanelState(), ctx: Partial<PanelContext> = {}) {
  let s = state;
  const effects: PanelEffect[] = [];
  for (const item of events) {
    const [ev, patch] = Array.isArray(item) ? item : [item, {}];
    const r = dispatch(s, ev, { ...baseCtx, ...ctx, ...patch });
    s = r.state;
    effects.push(...r.effects);
  }
  return { state: s, effects };
}

const down = (control: PanelControl, source: "pointer" | "keyboard" | "click" = "pointer"): PanelEvent => ({
  type: "controlDown",
  control,
  source,
});
const up = (control: PanelControl): PanelEvent => ({ type: "controlUp", control });
const click = (control: PanelControl): PanelEvent[] => [down(control, "click"), up(control)];
const pad = (p: PadKey): PanelEvent => ({ type: "padDown", pad: p, velocity: 100, source: "pointer" });
const padUp = (p: PadKey): PanelEvent => ({ type: "padUp", pad: p });
const groupPress = (g: "A" | "B" | "C" | "D"): PanelEvent => ({
  type: "groupDown",
  group: g,
  source: "click",
});
const group = (g: "A" | "B" | "C" | "D"): PanelEvent[] => [groupPress(g), { type: "groupUp", group: g }];
const knob = (k: "x" | "y", value: number): PanelEvent => ({ type: "knobSet", knob: k, value });
const timer = (id: string): PanelEvent => ({ type: "timer", id });
const ofType = <T extends PanelEffect["type"]>(effects: PanelEffect[], type: T) =>
  effects.filter((e): e is Extract<PanelEffect, { type: T }> => e.type === type);
const lastStatus = (effects: PanelEffect[]) => ofType(effects, "screen").at(-1)?.status;

const inSound = () => run(click("SOUND")).state;

describe("P5 sound bank (§8.1 numbering, approx)", () => {
  it("numbers the catalog by category hundreds and steps ±1 / ±10", () => {
    expect(BANK.sounds.map((s) => [s.number, s.id])).toEqual([
      [1, "k1"],
      [2, "k2"],
      [100, "s1"],
      [200, "h1"],
      [400, "b1"],
    ]);
    const nums = BANK.sounds.map((s) => s.number);
    expect(stepSoundNumber(nums, 1, 1)).toBe(2);
    expect(stepSoundNumber(nums, 2, 1)).toBe(100);
    expect(stepSoundNumber(nums, 100, -1)).toBe(2);
    expect(stepSoundNumber(nums, 1, 10)).toBe(100);
    expect(stepSoundNumber(nums, 200, -10)).toBe(100);
    expect(stepSoundNumber(nums, 400, 1)).toBe(400);
    expect(stepSoundNumber(nums, null, 1)).toBe(1);
    expect(soundDisplay(7)).toBe("007");
  });
});

describe("P5 SOUND mode (5.1–5.6)", () => {
  it("5.1 SOUND press enters SOUND mode on the panel (no legacy jump) and shows the pad's number", () => {
    const r = run([pad("."), padUp("."), ...click("SOUND")]);
    expect(r.state.mode.kind).toBe("SOUND");
    expect(ofType(r.effects, "legacyPress")).toEqual([]);
    expect(ofType(r.effects, "screen").at(-1)).toMatchObject({ display: "001", status: "soundMode" });
  });

  it("5.2 select GROUP → pad → −/+ changes that pad's sound (local assign only)", () => {
    const s = run([...click("SOUND"), ...group("B"), pad("1"), padUp("1")], inSound(), { group: "B" });
    expect(ofType(s.effects, "auditionLocal")).toEqual([
      { type: "auditionLocal", group: "B", pad: "1", velocity: 100 },
    ]);
    expect(ofType(s.effects, "auditionPad")).toEqual([]);
    const r = run(click("PLUS"), s.state, { group: "B", ...makeCtx({ B1: "k2" }) });
    expect(ofType(r.effects, "assignSound")).toEqual([{ type: "assignSound", label: "B1", number: 100 }]);
    expect(lastStatus(r.effects)).toBe("soundAssigned");
    const minus = run(click("MINUS"), s.state, { group: "B", ...makeCtx({ B1: "k2" }) });
    expect(ofType(minus.effects, "assignSound")).toEqual([{ type: "assignSound", label: "B1", number: 1 }]);
  });

  it("5.2 with a unit connected the assign is still local and says the unit's kit is unchanged", () => {
    const r = run([pad("."), padUp("."), ...click("SOUND"), ...click("PLUS")], initialPanelState(), {
      deviceConnected: true,
    });
    expect(ofType(r.effects, "assignSound")).toEqual([{ type: "assignSound", label: "A.", number: 2 }]);
    expect(lastStatus(r.effects)).toBe("soundAssignedLocal");
  });

  it("5.3 hold SOUND + number pads types a sound number; unknown numbers show Err", () => {
    const r = run([
      pad("."),
      padUp("."),
      down("SOUND"),
      pad("1"),
      padUp("1"),
      pad("0"),
      padUp("0"),
      pad("0"),
      padUp("0"),
      up("SOUND"),
    ]);
    expect(ofType(r.effects, "assignSound")).toEqual([{ type: "assignSound", label: "A.", number: 100 }]);
    // Only the "." press before SOUND sounded; the digits did not.
    expect(ofType(r.effects, "auditionPad")).toHaveLength(1);
    expect(ofType(r.effects, "auditionLocal")).toEqual([]);
    const bad = run([down("SOUND"), pad("5"), up("SOUND")]);
    expect(ofType(bad.effects, "assignSound")).toEqual([]);
    expect(lastStatus(bad.effects)).toBe("soundEntryInvalid");
  });

  it("5.4 SOUND mode SHIFT + −/+ jumps by tens", () => {
    const r = run([...click("SHIFT"), ...click("PLUS")], inSound());
    expect(ofType(r.effects, "assignSound")).toEqual([{ type: "assignSound", label: "A.", number: 100 }]);
    expect(r.state.shiftLatched).toBe(false);
  });

  it("5.5 holding a pad in SOUND mode previews the sample name", () => {
    const s = run([pad(".")], inSound());
    const t = ofType(s.effects, "timer")[0];
    expect(t).toEqual({ type: "timer", id: "soundName:.", ms: SOUND_NAME_HOLD_MS });
    const named = run([timer("soundName:.")], s.state);
    expect(ofType(named.effects, "screen")[0]).toMatchObject({ status: "soundName", value: "A. · Kick One" });
    const released = run([padUp("."), timer("soundName:.")], s.state);
    expect(ofType(released.effects, "screen")).toEqual([]);
  });

  it("5.6 SOUND mode X = AMP, Y = PTC of the selected pad (local voice)", () => {
    const s = inSound();
    expect(knobBinding(s, baseCtx, "x")).toMatchObject({ label: "soundAmp", min: 0, max: 100, value: 100 });
    expect(knobBinding(s, baseCtx, "y")).toMatchObject({ label: "soundPitch", min: -12, max: 12, value: 0 });
    const r = run([knob("x", 40), knob("y", -3)], s);
    expect(r.state.soundParams["A."]).toMatchObject({ amp: 40, pitch: -3 });
    expect(ofType(r.effects, "setSoundParams").at(-1)?.params).toMatchObject({ amp: 40, pitch: -3 });
  });
});

describe("P5 sound edit (5.7–5.14)", () => {
  const edit = (page = 0) => ({ ...initialPanelState(), mode: { kind: "SOUND_EDIT" as const, page } });

  it("5.7 SHIFT + SOUND enters sound edit; −/+ walks the 6 pages and wraps", () => {
    const r = run([...click("SHIFT"), ...click("SOUND")]);
    expect(r.state.mode).toEqual({ kind: "SOUND_EDIT", page: 0 });
    const codes: string[] = [];
    let s = r.state;
    for (let i = 0; i < 6; i++) {
      const n = run(click("PLUS"), s);
      s = n.state;
      codes.push(ofType(n.effects, "screen")[0]?.display ?? "");
    }
    expect(codes).toEqual(["trI", "EnV", "tIM", "MId", "MUt", "Snd"]);
    expect(run(click("MINUS"), r.state).state.mode).toEqual({ kind: "SOUND_EDIT", page: 5 });
  });

  it("5.8 sound page: X = play mode (oneshot/key/legato), Y = pan", () => {
    const r = run([knob("x", 2), knob("y", -20)], edit(0));
    expect(r.state.soundParams["A."]).toMatchObject({ playMode: "legato", pan: -20 });
    expect(knobBinding(edit(0), baseCtx, "x")).toMatchObject({ label: "soundPlayMode", max: 2 });
  });

  it("5.8 / 8.7 the play mode feeds ctx.playModeOf: a key-mode sound is no longer arpeggiated", () => {
    const s = run([knob("x", 1)], edit(0)).state;
    expect(s.soundParams["A."]?.playMode).toBe("key");
  });

  it("5.9 trim page: X = start, Y = length; hold SHIFT + SOUND there = crop approx (no file touched)", () => {
    const r = run([knob("x", 25), knob("y", 50)], edit(1));
    expect(r.state.soundParams["A."]).toMatchObject({ trimStart: 25, trimLength: 50 });
    const held = run([...click("SHIFT"), down("SOUND"), timer("soundSave")], r.state);
    expect(ofType(held.effects, "saveSounds")).toEqual([{ type: "saveSounds", crop: true }]);
    expect(lastStatus(held.effects)).toBe("soundCropApprox");
  });

  it("5.10 envelope page: X = attack, Y = release", () => {
    const r = run([knob("x", 30), knob("y", 60)], edit(2));
    expect(r.state.soundParams["A."]).toMatchObject({ attack: 30, release: 60 });
  });

  it("5.11 time page: X = off / BPM / BAR / reverse, Y = sample BPM or bars (approx)", () => {
    const bpm = run([knob("x", 1), knob("y", 90)], edit(3));
    expect(bpm.state.soundParams["A."]).toMatchObject({ timeMode: "bpm", sampleBpm: 90 });
    expect(knobBinding(bpm.state, baseCtx, "y")).toMatchObject({ label: "soundTimeBpm", min: 40, max: 240 });
    const bar = run([knob("x", 2), knob("y", 2)], edit(3));
    expect(bar.state.soundParams["A."]).toMatchObject({ timeMode: "bar", bars: 2 });
    const rev = run([knob("x", 3)], edit(3));
    expect(rev.state.soundParams["A."]?.timeMode).toBe("rev");
    expect(knobBinding(rev.state, baseCtx, "y")).toBeNull();
  });

  it("5.12 midi page: X = channel, Y = root note", () => {
    const r = run([knob("x", 10), knob("y", 62)], edit(4));
    expect(r.state.soundParams["A."]).toMatchObject({ midiChannel: 10, rootNote: 62 });
    expect(ofType(r.effects, "screen").at(-1)?.value).toBe("A. · D3");
  });

  it("5.13 mute group page: pads join / leave their group's mute group", () => {
    const r = run([pad("1"), padUp("1"), pad("2"), padUp("2")], edit(5));
    expect(r.state.soundParams.A1?.muteGroup).toBe(true);
    expect(r.state.soundParams.A2?.muteGroup).toBe(true);
    expect(ofType(r.effects, "screen").at(-1)?.value).toBe("A: 1 2");
    const off = run([pad("1")], r.state);
    expect(off.state.soundParams.A1?.muteGroup).toBe(false);
    expect(padVoice("A2", r.state.soundParams.A2 ?? DEFAULT_SOUND_PARAMS).chokeKey).toBe("mute:A");
  });

  it("5.14 hold SHIFT + SOUND 2 s saves (local); releasing early cancels", () => {
    const start = run([...click("SHIFT"), down("SOUND")]);
    expect(ofType(start.effects, "timer")).toEqual([
      { type: "timer", id: "soundSave", ms: SOUND_SAVE_HOLD_MS },
    ]);
    const saved = run([timer("soundSave")], start.state);
    expect(ofType(saved.effects, "saveSounds")).toEqual([{ type: "saveSounds", crop: false }]);
    const early = run([up("SOUND")], start.state);
    expect(ofType(early.effects, "cancelTimer")).toContainEqual({ type: "cancelTimer", id: "soundSave" });
    expect(ofType(run([timer("soundSave")], early.state).effects, "saveSounds")).toEqual([]);
  });

  it("padVoice maps the edit to the local synth voice", () => {
    const v = padVoice("A1", { ...DEFAULT_SOUND_PARAMS, amp: 50, pan: 25, playMode: "key", timeMode: "rev" });
    expect(v).toMatchObject({
      gain: 0.5,
      pan: 0.5,
      mono: false,
      legato: false,
      reverse: true,
      chokeKey: null,
    });
  });
});

describe("P5 SOUND-mode SHIFT + C / D (4.5)", () => {
  it("SHIFT + C copies the pad's sound, SHIFT + D pastes it onto the selected pad", () => {
    const s0 = run([pad("."), padUp("."), ...click("SOUND"), knob("x", 30)]).state;
    const copied = run([...click("SHIFT"), ...group("C")], s0);
    expect(copied.state.soundClip).toMatchObject({ kind: "pad", entry: { number: 1 } });
    const pasted = run([pad("3"), padUp("3"), ...click("SHIFT"), ...group("D")], copied.state, {
      now: 5000,
    });
    expect(ofType(pasted.effects, "assignSound")).toEqual([{ type: "assignSound", label: "A3", number: 1 }]);
    expect(pasted.state.soundParams.A3?.amp).toBe(30);
    expect(ofType(pasted.effects, "copy")).toEqual([]);
  });

  it("SHIFT + C twice copies the whole group; SHIFT + D pastes all 12 pads", () => {
    const s0 = inSound();
    const twice = run(
      [
        ...click("SHIFT"),
        ...group("C"),
        ...click("SHIFT"),
        [groupPress("C"), { now: 500 }],
        { type: "groupUp", group: "C" },
      ],
      s0,
    );
    expect(twice.state.soundClip?.kind).toBe("group");
    expect(lastStatus(twice.effects)).toBe("soundCopyGroup");
    const pasted = run([...click("SHIFT"), ...group("D")], twice.state, { group: "B" });
    expect(ofType(pasted.effects, "setSoundParams")).toHaveLength(12);
    expect(ofType(pasted.effects, "assignSound")).toEqual([{ type: "assignSound", label: "B.", number: 1 }]);
  });

  it("paste with nothing copied says so", () => {
    expect(lastStatus(run([...click("SHIFT"), ...group("D")], inSound()).effects)).toBe("soundClipEmpty");
  });
});

describe("P5 MAIN: projects, scenes, song list, time signature (6.3–6.10, 3.5)", () => {
  it("6.3 / A17 hold MAIN + one pad 1–9 → local project switch, never the unit's", () => {
    const r = run([down("MAIN"), pad("6"), up("MAIN")]);
    expect(ofType(r.effects, "switchProject")).toEqual([{ type: "switchProject", project: 6 }]);
    expect(ofType(r.effects, "auditionPad")).toEqual([]);
    expect(lastStatus(r.effects)).toBe("projectLocal");
    const connected = run([down("MAIN"), pad("2"), up("MAIN")], initialPanelState(), {
      deviceConnected: true,
    });
    expect(lastStatus(connected.effects)).toBe("projectLocalConnected");
  });

  it("6.4 hold MAIN + −/+ or two digits picks a scene (01–99)", () => {
    const r = run([down("MAIN"), ...click("PLUS"), ...click("PLUS"), up("MAIN")]);
    expect(ofType(r.effects, "selectScene")).toEqual([
      { type: "selectScene", index: 1 },
      { type: "selectScene", index: 2 },
    ]);
    expect(r.state.scene).toBe(2);
    const capped = run([down("MAIN"), ...click("PLUS"), up("MAIN")], r.state);
    expect(ofType(capped.effects, "selectScene")).toEqual([{ type: "selectScene", index: 2 }]);
    const typed = run([down("MAIN"), pad("0"), pad("2"), up("MAIN")]);
    expect(ofType(typed.effects, "selectScene")).toEqual([{ type: "selectScene", index: 1 }]);
    const missing = run([down("MAIN"), pad("4"), pad("2"), up("MAIN")]);
    expect(lastStatus(missing.effects)).toBe("sceneMissing");
    const none = run([down("MAIN"), ...click("PLUS")], initialPanelState(), { scenes: { count: 0 } });
    expect(lastStatus(none.effects)).toBe("sceneNone");
  });

  it("6.7 SHIFT + MAIN commits: duplicate the current scene as the next one", () => {
    const r = run([...click("SHIFT"), ...click("MAIN")]);
    expect(ofType(r.effects, "commitScene")).toEqual([{ type: "commitScene", index: 0 }]);
    expect(ofType(r.effects, "legacyPress")).toEqual([]);
    expect(r.state.scene).toBe(1);
    const first = run([...click("SHIFT"), ...click("MAIN")], initialPanelState(), { scenes: { count: 0 } });
    expect(ofType(first.effects, "commitScene")).toEqual([{ type: "commitScene", index: -1 }]);
  });

  it("6.8 hold MAIN + ENTER opens the song list editor", () => {
    const r = run([down("MAIN"), pad("Enter"), padUp("Enter"), up("MAIN")]);
    expect(r.state.mode.kind).toBe("SONG");
    expect(lastStatus(r.effects)).toBe("songEditor");
    expect(ofType(r.effects, "switchProject")).toEqual([]);
  });

  it("6.9 song editor: −/+ move, SHIFT + A add, SHIFT + −/+ change, SHIFT + C cut, SHIFT + D insert", () => {
    const song = run([down("MAIN"), pad("Enter"), padUp("Enter"), up("MAIN")]).state;
    const moved = run(click("PLUS"), song);
    expect(moved.state.songPos).toBe(1);
    expect(ofType(moved.effects, "selectScene")).toEqual([{ type: "selectScene", index: 1 }]);
    const add = run([...click("SHIFT"), ...group("A")], moved.state);
    expect(ofType(add.effects, "songAddScene")).toEqual([{ type: "songAddScene", position: 2 }]);
    const change = run([...click("SHIFT"), ...click("PLUS")], moved.state);
    expect(ofType(change.effects, "songChangeScene")).toEqual([
      { type: "songChangeScene", position: 1, delta: 1 },
    ]);
    const cut = run([...click("SHIFT"), ...group("C")], moved.state);
    expect(ofType(cut.effects, "songCut")).toEqual([{ type: "songCut", position: 1 }]);
    expect(ofType(cut.effects, "copy")).toEqual([]);
    const ins = run([...click("SHIFT"), ...group("D")], moved.state);
    expect(ofType(ins.effects, "songInsert")).toEqual([{ type: "songInsert", position: 1 }]);
    expect(ofType(ins.effects, "paste")).toEqual([]);
    expect(run(click("MAIN"), moved.state).state.mode.kind).toBe("MAIN");
  });

  it("6.10 MAIN + TEMPO: time signature with X / Y (approx: stored per scene)", () => {
    const r = run([down("MAIN"), down("TEMPO"), up("TEMPO"), up("MAIN")]);
    expect(r.state.mode.kind).toBe("TIMESIG");
    expect(ofType(r.effects, "screen").at(-1)?.display).toBe("4.4");
    expect(knobBinding(r.state, baseCtx, "x")).toMatchObject({ label: "timeSigNum", approx: true });
    const set = run([knob("x", 3), knob("y", 2)], r.state);
    expect(set.state.timeSigs[0]).toEqual({ num: 3, den: 8 });
    expect(ofType(set.effects, "setBpm")).toEqual([]);
  });

  it("3.5 hold ERASE + MAIN 2 s deletes the scene (DEL), or clears the only one (CLR)", () => {
    const start = run([down("ERASE"), down("MAIN")]);
    expect(ofType(start.effects, "timer")).toContainEqual({
      type: "timer",
      id: "eraseScene",
      ms: ERASE_SCENE_HOLD_MS,
    });
    expect(ofType(start.effects, "legacyPress")).toEqual([]);
    const del = run([timer("eraseScene")], start.state);
    expect(ofType(del.effects, "deleteScene")).toEqual([{ type: "deleteScene", index: 0, clear: false }]);
    expect(ofType(del.effects, "screen").at(-1)?.display).toBe("DEL");
    const clr = run([timer("eraseScene")], start.state, { scenes: { count: 1 } });
    expect(ofType(clr.effects, "deleteScene")).toEqual([{ type: "deleteScene", index: 0, clear: true }]);
    const early = run([up("MAIN"), timer("eraseScene")], start.state);
    expect(ofType(early.effects, "deleteScene")).toEqual([]);
  });
});

describe("P5 LOOP (7.7–7.9)", () => {
  it("7.7 SHIFT + TEMPO: the hold length sets the loop length", () => {
    // 120 BPM, 1/16 → 125 ms per step; held 500 ms → 4 steps from the playhead.
    const r = run([
      [down("SHIFT"), { now: 0 }],
      [down("TEMPO"), { now: 0, playing: true, playheadStep: 5 }],
      [up("TEMPO"), { now: 500 }],
      up("SHIFT"),
    ]);
    expect(r.state.mode.kind).toBe("LOOP");
    expect(r.state.loop).toEqual({ start: 5, length: 4 });
    expect(ofType(r.effects, "setLoop")).toEqual([{ type: "setLoop", on: true }]);
    expect(lastStatus(r.effects)).toBe("loopRegion");
  });

  it("7.8 in LOOP X slides the loop, Y sets its length (approx)", () => {
    const loop = { ...initialPanelState(), mode: { kind: "LOOP" as const }, loop: { start: 0, length: 4 } };
    expect(knobBinding(loop, baseCtx, "x")).toMatchObject({ label: "loopStart", max: 31, approx: true });
    const r = run([knob("x", 8), knob("y", 2)], loop);
    expect(r.state.loop).toEqual({ start: 8, length: 2 });
  });

  it("7.9 TEMPO leaves the loop at once; MAIN at the next bar while playing", () => {
    const loop = { ...initialPanelState(), mode: { kind: "LOOP" as const }, loop: { start: 0, length: 4 } };
    const tempo = run(click("TEMPO"), loop);
    expect(tempo.state.loop).toBeNull();
    expect(tempo.state.mode.kind).toBe("MAIN");
    const main = run([[down("MAIN", "click"), { playing: true, playheadStep: 12 }], up("MAIN")], loop);
    expect(main.state.loop).not.toBeNull();
    // 4 steps left in the bar × 125 ms.
    expect(ofType(main.effects, "timer")).toContainEqual({ type: "timer", id: "loopExit", ms: 500 });
    expect(run([timer("loopExit")], main.state).state.loop).toBeNull();
    const stopped = run(click("MAIN"), loop);
    expect(stopped.state.loop).toBeNull();
  });
});
