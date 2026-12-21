/**
 * iOS Safari Audio Session (navigator.audioSession, Safari 16.4+).
 *
 * "playback" lets Web Audio sound with the ring/silent switch on, but iOS then refuses
 * microphone/USB capture with "AudioSession category is not compatible with audio capture".
 * So: playback by default, switch to "play-and-record" right before any getUserMedia.
 * Browsers without the API are untouched.
 */
type AudioSessionLike = { type: string };

function session(): AudioSessionLike | null {
  if (typeof navigator === "undefined") return null;
  return (navigator as unknown as { audioSession?: AudioSessionLike }).audioSession ?? null;
}

function setType(type: string): void {
  const s = session();
  if (!s) return;
  try {
    s.type = type;
  } catch {
    // Older Safari: ignore.
  }
}

/** Default for the app: sound even with the silent switch on. */
export function setPlaybackSession(): void {
  const s = session();
  if (s && s.type === "play-and-record") return; // capture already running; keep it
  setType("playback");
}

let liveTracks = 0;

/** Tests only: forget tracks a previous test left running. */
export function resetAudioSessionForTests(): void {
  liveTracks = 0;
}

/**
 * getUserMedia for audio, with the session switched to a capture-compatible category first.
 * When the last captured track is stopped the session goes back to "playback": under
 * "play-and-record" iOS mutes Web Audio again when the silent switch is on.
 */
export async function captureAudio(constraints: MediaStreamConstraints): Promise<MediaStream> {
  setType("play-and-record");
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia(constraints);
  } catch (err) {
    if (liveTracks === 0) setType("playback");
    throw err;
  }
  for (const track of stream.getTracks?.() ?? []) {
    liveTracks += 1;
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      liveTracks -= 1;
      if (liveTracks === 0) setType("playback");
    };
    const stop = track.stop.bind(track);
    track.stop = () => {
      stop();
      release();
    };
    track.addEventListener?.("ended", release);
  }
  return stream;
}
