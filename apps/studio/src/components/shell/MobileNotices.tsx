import { useEffect, useState } from "react";
import { setPlaybackSession, startSilentKeepalive } from "@/audio/audio-session";
import { getBrowserSynth } from "@/audio/synth-singleton";
import { pick } from "@/i18n";
import { useI18n } from "@/stores/i18n-store";
import { useStudioStore } from "@/stores/studio-store";

function isIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  return (
    /iP(hone|ad|od)/.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent))
  );
}

function audioRunning(): boolean {
  return getBrowserSynth().context?.state === "running";
}

/**
 * Browsers start Web Audio suspended until a user gesture, and the synth is enabled at
 * bootstrap (no gesture), so pads stayed silent on phones. Resume on the first tap anywhere,
 * and say so until it is running. Also explains that Web MIDI (hardware) needs desktop or
 * Android Chrome.
 */
export function MobileNotices() {
  const { locale } = useI18n();
  const browserSound = useStudioStore((s) => s.browserSound);
  const view = useStudioStore((s) => s.view);
  const [running, setRunning] = useState(audioRunning);

  useEffect(() => {
    // iOS 16.4+: play Web Audio even when the ring/silent switch is on.
    setPlaybackSession();
    if (!isIOS()) return;
    // Keep a silent media element playing (restarted on any tap if iOS paused it).
    const keep = () => startSilentKeepalive();
    window.addEventListener("pointerdown", keep, true);
    return () => window.removeEventListener("pointerdown", keep, true);
  }, []);

  useEffect(() => {
    if (running || !browserSound) return;
    const unlock = () => {
      try {
        getBrowserSynth().enable();
      } catch {
        return;
      }
      const ctx = getBrowserSynth().context;
      if (!ctx) return;
      void ctx.resume().then(() => setRunning(ctx.state === "running"));
    };
    window.addEventListener("pointerdown", unlock, true);
    window.addEventListener("keydown", unlock, true);
    return () => {
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("keydown", unlock, true);
    };
  }, [running, browserSound]);

  const noWebMidi = typeof navigator !== "undefined" && !navigator.requestMIDIAccess;
  const showAudio = browserSound && !running;
  const showMidi = noWebMidi && view === "device";
  if (!showAudio && !showMidi) return null;

  return (
    <div
      className="flex flex-col gap-1 border-b border-te-ink/25 bg-te-orange-soft px-3 py-1.5 text-xs"
      role="status"
    >
      {showAudio ? (
        <p>
          {pick(locale, {
            en: "Tap anywhere to turn on sound.",
            zhCN: "点一下画面开启声音。",
            zhTW: "點一下畫面開啟聲音。",
          })}
          {isIOS()
            ? pick(locale, {
                en: " No sound on iPhone? Check the silent switch.",
                zhCN: " iPhone 没声音请检查静音开关。",
                zhTW: " iPhone 沒聲音請檢查靜音開關。",
              })
            : null}
        </p>
      ) : null}
      {showMidi ? (
        <p>
          {pick(locale, {
            en: "This browser has no Web MIDI, so it can't connect to an EP-133. Use Chrome on a computer or Android. The simulator still works here.",
            zhCN: "这个浏览器不支持 Web MIDI，无法连接 EP-133 实机。请用电脑或 Android 的 Chrome；这里仍可使用模拟器。",
            zhTW: "這個瀏覽器不支援 Web MIDI，接不了 EP-133 實機。請用電腦或 Android 的 Chrome；這裡仍可使用模擬器。",
          })}
        </p>
      ) : null}
    </div>
  );
}
