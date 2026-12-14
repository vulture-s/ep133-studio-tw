import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BrowserSynth } from "../browser-synth";
import type { SampleCatalog } from "../sample-catalog";

function createAudioParam(initial = 1) {
  return {
    value: initial,
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  };
}

function createFakeAudioContext() {
  const bufferSources: Array<{
    buffer: AudioBuffer | null;
    playbackRate: ReturnType<typeof createAudioParam>;
    connect: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    onended: (() => void) | null;
  }> = [];

  const oscillators: Array<{
    type: OscillatorType;
    frequency: ReturnType<typeof createAudioParam>;
    connect: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
  }> = [];

  const gains: Array<{
    gain: ReturnType<typeof createAudioParam>;
    connect: ReturnType<typeof vi.fn>;
  }> = [];

  class FakeAudioContext {
    currentTime = 1;
    sampleRate = 44100;
    destination = {};

    resume = vi.fn().mockResolvedValue(undefined);
    decodeAudioData = vi.fn().mockResolvedValue({ duration: 1 } as AudioBuffer);

    createDynamicsCompressor() {
      return { connect: vi.fn().mockReturnThis() };
    }

    createGain() {
      const node = {
        gain: createAudioParam(1),
        connect: vi.fn((dest: unknown) => dest),
      };
      gains.push(node);
      return node;
    }

    createBuffer(channels: number, length: number, sampleRate: number) {
      return {
        numberOfChannels: channels,
        length,
        sampleRate,
        getChannelData: () => new Float32Array(length),
      } as unknown as AudioBuffer;
    }

    createBufferSource() {
      const node = {
        buffer: null as AudioBuffer | null,
        playbackRate: createAudioParam(1),
        connect: vi.fn((dest: unknown) => dest),
        start: vi.fn(),
        stop: vi.fn(),
        onended: null as (() => void) | null,
      };
      bufferSources.push(node);
      return node;
    }

    createOscillator() {
      const node = {
        type: "sine" as OscillatorType,
        frequency: createAudioParam(440),
        connect: vi.fn((dest: unknown) => dest),
        start: vi.fn(),
        stop: vi.fn(),
      };
      oscillators.push(node);
      return node;
    }

    createBiquadFilter() {
      return {
        type: "lowpass" as BiquadFilterType,
        frequency: createAudioParam(1000),
        Q: createAudioParam(1),
        connect: vi.fn((dest: unknown) => dest),
      };
    }
  }

  return { FakeAudioContext, bufferSources, oscillators, gains };
}

const TEST_CATALOG: SampleCatalog = {
  version: 1,
  samples: [
    {
      id: "kick-acoustic",
      name: "Acoustic Kick",
      category: "kicks",
      file: "kicks/kick-acoustic.mp3",
      source: "Virtuosity Drums",
      license: "CC0-1.0",
      gain: 0.95,
      duration: 0.75,
      tags: ["acoustic"],
    },
    {
      id: "kick-808",
      name: "808 Kick",
      category: "kicks",
      file: "kicks/kick-808.mp3",
      source: "koii-studio Synth",
      license: "MIT",
      gain: 0.9,
      duration: 1.2,
      tags: ["808"],
    },
    {
      id: "bass-upright",
      name: "Upright Bass A1",
      category: "bass",
      file: "bass/bass-upright.mp3",
      source: "Karoryfer Meatbass",
      license: "CC0-1.0",
      gain: 0.9,
      duration: 1.8,
      tags: ["bass"],
      rootNote: 33,
      decay: 0.9,
    },
  ],
  kits: [
    {
      id: "ep133-default",
      name: "Default",
      nameZh: "默认",
      description: "Default kit",
      descriptionZh: "默认套组",
      roles: { kick: "kick-acoustic", bass: "bass-upright" },
      pads: { "A.": "kick-acoustic", "B.": "bass-upright" },
    },
    {
      id: "electronic-808",
      name: "808",
      nameZh: "808",
      description: "808 kit",
      descriptionZh: "808 套组",
      roles: { kick: "kick-808", bass: "bass-upright" },
      pads: { "A.": "kick-808", "B.": "bass-upright" },
    },
  ],
};

describe("BrowserSynth", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("falls back to procedural oscillator synthesis when no sample buffer is loaded", () => {
    const fake = createFakeAudioContext();
    vi.stubGlobal("AudioContext", fake.FakeAudioContext);

    const synth = new BrowserSynth();
    synth.enable();
    synth.trigger("kick", 100);

    expect(fake.oscillators).toHaveLength(1);
    expect(fake.bufferSources).toHaveLength(0);
  });

  it("plays the loaded sample buffer instead of procedural oscillators", () => {
    const fake = createFakeAudioContext();
    vi.stubGlobal("AudioContext", fake.FakeAudioContext);

    const synth = new BrowserSynth();
    synth.enable();
    const kickBuffer = { duration: 0.8 } as AudioBuffer;
    synth.setSampleBuffer("kick", kickBuffer);

    synth.trigger("kick", 110);

    expect(fake.oscillators).toHaveLength(0);
    expect(fake.bufferSources).toHaveLength(1);
    expect(fake.bufferSources[0]?.buffer).toBe(kickBuffer);
    expect(fake.bufferSources[0]?.start).toHaveBeenCalledTimes(1);
    expect(fake.bufferSources[0]?.stop).not.toHaveBeenCalled();
  });

  it("pitch-shifts melodic samples relative to their rootNote", () => {
    const fake = createFakeAudioContext();
    vi.stubGlobal("AudioContext", fake.FakeAudioContext);

    const synth = new BrowserSynth();
    synth.enable();
    const bassBuffer = { duration: 1.8 } as AudioBuffer;
    const keysBuffer = { duration: 2.0 } as AudioBuffer;
    synth.setSampleBuffer("bass", bassBuffer);
    synth.setSampleBuffer("keys", keysBuffer);

    synth.trigger("bass", 100, 45);
    synth.trigger("keys", 100, 60);

    expect(fake.bufferSources).toHaveLength(2);
    expect(fake.bufferSources[0]?.playbackRate.value).toBeCloseTo(2, 5);
    expect(fake.bufferSources[1]?.playbackRate.value).toBeCloseTo(2, 5);
    expect(fake.bufferSources[0]?.stop).toHaveBeenCalledTimes(1);
    expect(fake.bufferSources[1]?.stop).toHaveBeenCalledTimes(1);
  });

  it("KEYS mode (9.1): `semitones` shifts a sample's playbackRate and a synth voice's frequency", () => {
    const fake = createFakeAudioContext();
    vi.stubGlobal("AudioContext", fake.FakeAudioContext);

    const synth = new BrowserSynth();
    synth.enable();
    synth.setSampleBuffer("kick", { duration: 0.8 } as AudioBuffer);
    synth.trigger("kick", 100, undefined, undefined, 12);
    synth.trigger("kick", 100, undefined, undefined, -12);
    synth.trigger("kick", 100);
    expect(fake.bufferSources[0]?.playbackRate.value).toBeCloseTo(2, 5);
    expect(fake.bufferSources[1]?.playbackRate.value).toBeCloseTo(0.5, 5);
    expect(fake.bufferSources[2]?.playbackRate.value).toBeCloseTo(1, 5);

    // No sample loaded → procedural voice: oscillator frequency scaled (155 Hz kick start).
    synth.trigger("snare", 100, undefined, undefined, 7);
    const tone = fake.oscillators.at(-1);
    expect(tone?.frequency.setValueAtTime).toHaveBeenCalledWith(
      expect.closeTo(200 * 2 ** (7 / 12), 3),
      1.005,
    );
    // The shift does not leak into the next voice.
    synth.trigger("snare", 100);
    expect(fake.oscillators.at(-1)?.frequency.setValueAtTime).toHaveBeenCalledWith(200, 1.005);
  });

  it("FADER (P4): a group's mix routes its voices through gain / HPF / LPF (pitch, velocity, attack applied); master volume sets the output", () => {
    const fake = createFakeAudioContext();
    vi.stubGlobal("AudioContext", fake.FakeAudioContext);

    const synth = new BrowserSynth();
    synth.setMasterVolume(50);
    synth.enable();
    expect(synth.getMasterLevel()).toBeCloseTo(0.425);
    synth.setSampleBuffer("kick", { duration: 0.8 } as AudioBuffer);
    synth.setGroupMix("A", {
      gain: 0.5,
      pan: 0,
      lpfHz: 800,
      hpfHz: 40,
      semitones: 12,
      velocityScale: 0.5,
      attack: 0,
      releaseScale: 1,
    });
    const before = fake.gains.length;
    synth.trigger("kick", 100, undefined, "A1");
    // Strip input gain created and set to the group level.
    const strip = fake.gains[before];
    expect(strip?.gain.value).toBe(0.5);
    expect(fake.bufferSources.at(-1)?.playbackRate.value).toBeCloseTo(2, 5);
    // Group B has no mix: its voice is unchanged and goes straight to the output.
    synth.trigger("kick", 100, undefined, "B1");
    expect(fake.bufferSources.at(-1)?.playbackRate.value).toBeCloseTo(1, 5);
    // Changing the mix updates the existing strip.
    synth.setGroupMix("A", {
      gain: 0.2,
      pan: 0,
      lpfHz: 800,
      hpfHz: 40,
      semitones: 0,
      velocityScale: 1,
      attack: 0,
      releaseScale: 1,
    });
    expect(strip?.gain.value).toBe(0.2);
  });

  it("SOUND / sound edit (P5): a pad voice applies amp, pitch, trim, stretch, mono cut and mute group — local playback", () => {
    const fake = createFakeAudioContext();
    vi.stubGlobal("AudioContext", fake.FakeAudioContext);
    const synth = new BrowserSynth();
    synth.enable();
    synth.setSampleBuffer("kick", { duration: 1 } as AudioBuffer);
    const voice = {
      gain: 0.5,
      semitones: 12,
      pan: 0,
      trimStart: 0.25,
      trimLength: 0.5,
      attackSec: 0,
      releaseFraction: 1,
      reverse: false,
      stretchBpm: null,
      stretchBars: null,
      mono: true,
      legato: false,
      chokeKey: "mute:A",
    };
    synth.setPadVoice("A1", voice);
    synth.setPadVoice("A2", { ...voice, semitones: 0, trimStart: 0, trimLength: 1, mono: false });
    synth.trigger("kick", 127, undefined, "A1");
    const first = fake.bufferSources.at(-1);
    expect(first?.playbackRate.value).toBeCloseTo(2, 5);
    // start(when, offset, duration): trim 25 % in, half of the rest.
    expect(first?.start).toHaveBeenCalledWith(expect.any(Number), 0.25, 0.375);
    // Oneshot = monophonic: the same pad cuts its previous voice.
    synth.trigger("kick", 127, undefined, "A1");
    expect(first?.stop).toHaveBeenCalled();
    // Mute group: another pad of the group cuts the last one.
    const second = fake.bufferSources.at(-1);
    synth.trigger("kick", 127, undefined, "A2");
    expect(second?.stop).toHaveBeenCalled();
    // BPM stretch: sample 60 BPM in a 120 BPM project plays twice as fast.
    synth.setProjectBpm(120);
    synth.setPadVoice("A3", {
      ...voice,
      semitones: 0,
      trimStart: 0,
      trimLength: 1,
      stretchBpm: 60,
      chokeKey: null,
    });
    synth.trigger("kick", 127, undefined, "A3");
    expect(fake.bufferSources.at(-1)?.playbackRate.value).toBeCloseTo(2, 5);
    // No pad voice = old behaviour (plain start, no offset).
    synth.trigger("kick", 127, undefined, "B1");
    expect(fake.bufferSources.at(-1)?.start).toHaveBeenCalledWith(expect.any(Number));
  });

  it("chokes an active openhat when closed hat triggers", () => {
    const fake = createFakeAudioContext();
    vi.stubGlobal("AudioContext", fake.FakeAudioContext);

    const synth = new BrowserSynth();
    synth.enable();
    synth.setSampleBuffer("openhat", { duration: 1.4 } as AudioBuffer);
    synth.setSampleBuffer("hat", { duration: 0.4 } as AudioBuffer);

    synth.trigger("openhat", 100);
    const openHatSource = fake.bufferSources[0];
    expect(openHatSource?.stop).not.toHaveBeenCalled();

    synth.trigger("hat", 100);
    expect(openHatSource?.stop).toHaveBeenCalledTimes(1);
  });

  it("loads catalog, resolves 48-pad kit presets, switches kits, and supports pad overrides", async () => {
    const fake = createFakeAudioContext();
    vi.stubGlobal("AudioContext", fake.FakeAudioContext);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.endsWith("catalog.json")) {
          return { ok: true, json: async () => TEST_CATALOG };
        }
        return { ok: true, arrayBuffer: async () => new ArrayBuffer(16) };
      }),
    );

    const synth = new BrowserSynth();
    const acousticBuf = { duration: 0.75 } as AudioBuffer;
    const kick808Buf = { duration: 1.2 } as AudioBuffer;
    const bassBuf = { duration: 1.8 } as AudioBuffer;
    synth.setSampleBuffer("kick-acoustic", acousticBuf);
    synth.setSampleBuffer("kick-808", kick808Buf);
    synth.setSampleBuffer("bass-upright", bassBuf);

    const loaded = await synth.loadCatalog();
    expect(loaded?.samples).toHaveLength(3);

    synth.enable();
    synth.trigger("kick", 110, 36, "A.");
    expect(fake.bufferSources[0]?.buffer).toBe(acousticBuf);

    // Switch kit -> A. should now resolve to kick-808
    synth.setKit("electronic-808");
    synth.trigger("kick", 110, 36, "A.");
    expect(fake.bufferSources[1]?.buffer).toBe(kick808Buf);

    // Per-pad override -> A. overridden back to kick-acoustic
    synth.setPadSample("A.", "kick-acoustic");
    synth.trigger("kick", 110, 36, "A.");
    expect(fake.bufferSources[2]?.buffer).toBe(acousticBuf);

    // Chromatic melodic track (no padLabel) pitch-shifts bass-upright relative to rootNote 33
    synth.trigger("bass", 100, 45);
    expect(fake.bufferSources[3]?.buffer).toBe(bassBuf);
    expect(fake.bufferSources[3]?.playbackRate.value).toBeCloseTo(2, 5);
  });
});
