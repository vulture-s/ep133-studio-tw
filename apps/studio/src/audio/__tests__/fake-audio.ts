import { vi } from "vitest";

/** A fuller fake Web Audio graph for P6 tests (FX nodes, media stream, script processor). */
export interface FakeNode {
  kind: string;
  connections: unknown[];
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  [key: string]: unknown;
}

export function fakeParam(value = 1) {
  return {
    value,
    setValueAtTime: vi.fn(function (this: { value: number }, v: number) {
      this.value = v;
    }),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  };
}

export function createFullFakeAudio() {
  const nodes: FakeNode[] = [];
  const make = (kind: string, extra: Record<string, unknown> = {}): FakeNode => {
    const node: FakeNode = {
      kind,
      connections: [],
      connect: vi.fn((dest: unknown) => {
        node.connections.push(dest);
        return dest;
      }),
      disconnect: vi.fn(() => {
        node.connections = [];
      }),
      ...extra,
    };
    nodes.push(node);
    return node;
  };

  class FakeAudioContext {
    currentTime = 1;
    sampleRate = 8000;
    destination = make("destination");
    resume = vi.fn().mockResolvedValue(undefined);
    decodeAudioData = vi.fn().mockResolvedValue({ duration: 1 } as AudioBuffer);
    createGain() {
      return make("gain", { gain: fakeParam(1) });
    }
    createDynamicsCompressor() {
      return make("compressor", {
        attack: fakeParam(0.003),
        release: fakeParam(0.25),
        threshold: fakeParam(-24),
        ratio: fakeParam(12),
      });
    }
    createBiquadFilter() {
      return make("biquad", {
        type: "lowpass",
        frequency: fakeParam(350),
        Q: fakeParam(1),
        gain: fakeParam(0),
      });
    }
    createStereoPanner() {
      return make("panner", { pan: fakeParam(0) });
    }
    createDelay() {
      return make("delay", { delayTime: fakeParam(0) });
    }
    createConvolver() {
      return make("convolver", { buffer: null });
    }
    createWaveShaper() {
      return make("shaper", { curve: null });
    }
    createOscillator() {
      return make("oscillator", {
        type: "sine",
        frequency: fakeParam(440),
        start: vi.fn(),
        stop: vi.fn(),
      });
    }
    createBufferSource() {
      return make("source", {
        buffer: null,
        playbackRate: fakeParam(1),
        start: vi.fn(),
        stop: vi.fn(),
        onended: null,
      });
    }
    createBuffer(channels: number, length: number, sampleRate: number) {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        numberOfChannels: channels,
        length,
        sampleRate,
        duration: length / sampleRate,
        getChannelData: (ch: number) => data[ch] as Float32Array,
      } as unknown as AudioBuffer;
    }
    createMediaStreamSource(stream: unknown) {
      return make("mediaSource", { stream });
    }
    createScriptProcessor() {
      return make("processor", { onaudioprocess: null });
    }
  }

  const ofKind = (kind: string) => nodes.filter((n) => n.kind === kind);
  return { FakeAudioContext, nodes, ofKind };
}

/** A buffer with `data` in channel 0 (for chop / tempo tests). */
export function bufferOf(data: Float32Array, sampleRate = 8000): AudioBuffer {
  return {
    numberOfChannels: 1,
    length: data.length,
    sampleRate,
    duration: data.length / sampleRate,
    getChannelData: () => data,
  } as unknown as AudioBuffer;
}
