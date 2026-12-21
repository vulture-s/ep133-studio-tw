import { afterEach, describe, expect, it, vi } from "vitest";
import { captureAudio, resetAudioSessionForTests, setPlaybackSession } from "../audio-session";

const nav = navigator as unknown as Record<string, unknown>;

afterEach(() => {
  resetAudioSessionForTests();
  delete nav.audioSession;
  vi.restoreAllMocks();
});

function install(type = "auto") {
  const order: string[] = [];
  const s = {
    _t: type,
    get type() {
      return this._t;
    },
    set type(v: string) {
      order.push(`type=${v}`);
      this._t = v;
    },
  };
  nav.audioSession = s;
  const gum = vi.fn(async () => {
    order.push(`gum(type=${s.type})`);
    const track = { stop: vi.fn(), addEventListener: vi.fn() };
    return { getTracks: () => [track] } as unknown as MediaStream;
  });
  Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: gum }, configurable: true });
  return { s, gum, order };
}

describe("audio-session", () => {
  it("switches to play-and-record before getUserMedia (iOS rejects capture under playback)", async () => {
    const { order } = install("playback");
    await captureAudio({ audio: true });
    expect(order).toEqual(["type=play-and-record", "gum(type=play-and-record)"]);
  });

  it("goes back to playback when the last captured track stops (silent switch mutes play-and-record)", async () => {
    const { s } = install("playback");
    const a = await captureAudio({ audio: true });
    const b = await captureAudio({ audio: true });
    a.getTracks()[0]?.stop();
    expect(s.type).toBe("play-and-record");
    b.getTracks()[0]?.stop();
    expect(s.type).toBe("playback");
    b.getTracks()[0]?.stop();
    expect(s.type).toBe("playback");
  });

  it("goes back to playback when capture is refused", async () => {
    const { s, gum } = install("playback");
    gum.mockRejectedValueOnce(new Error("denied"));
    await expect(captureAudio({ audio: true })).rejects.toThrow("denied");
    expect(s.type).toBe("playback");
  });

  it("playback default does not downgrade a running capture session", () => {
    const { s } = install("play-and-record");
    setPlaybackSession();
    expect(s.type).toBe("play-and-record");
  });

  it("sets playback otherwise", () => {
    const { s } = install("auto");
    setPlaybackSession();
    expect(s.type).toBe("playback");
  });

  it("works without the API", async () => {
    const { gum } = install();
    delete nav.audioSession;
    setPlaybackSession();
    await captureAudio({ audio: true });
    expect(gum).toHaveBeenCalledOnce();
  });
});
