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

/** getUserMedia for audio, with the session switched to a capture-compatible category first. */
export async function captureAudio(constraints: MediaStreamConstraints): Promise<MediaStream> {
  setType("play-and-record");
  return navigator.mediaDevices.getUserMedia(constraints);
}
