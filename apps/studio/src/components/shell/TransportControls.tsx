import { PlainButton } from "@ep133/ui/button";
import { LcdReadout } from "@ep133/ui/lcd-readout";
import { Separator } from "@ep133/ui/separator";
import { Toggle as TogglePrimitive } from "@ui-sdk/react/toggle";
import { PlayIcon, RepeatIcon, SquareIcon, TargetIcon } from "lucide-react";
import { NowPlayingBar } from "@/components/shell/NowPlayingBar";
import { TePressedLed, TeSilk, teKeycap } from "@/components/shell/te-key";
import { HoverTip } from "@/components/ui/hover-tip";
import { useEditorStore } from "@/stores/editor-store";
import { useI18n } from "@/stores/i18n-store";
import { useStudioStore } from "@/stores/studio-store";

export function TransportControls() {
  const { messages } = useI18n();
  const playingMark = useStudioStore((s) => s.playingMark);
  const loop = useStudioStore((s) => s.loop);
  const setLoop = useStudioStore((s) => s.setLoop);
  const focus = useStudioStore((s) => s.focus);
  const setFocus = useStudioStore((s) => s.setFocus);
  const playWhat = useStudioStore((s) => s.playWhat);
  const stopPlayback = useStudioStore((s) => s.stopPlayback);
  const bpm = useEditorStore((s) => s.model?.bpm ?? 120);
  const editModel = useEditorStore((s) => s.editModel);

  const key = "max-md:min-h-11 max-md:px-3 h-7 px-2.5";
  return (
    <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5 md:flex-none md:justify-start">
      <fieldset
        className="m-0 flex min-w-0 items-start gap-1.5 border-0 p-0"
        aria-label={messages.topbar.transportAria}
      >
        <div className="flex flex-col items-center gap-1">
          <HoverTip id="playPattern">
            <PlainButton
              type="button"
              className={teKeycap(playingMark === "pattern" ? "orange" : "light", key)}
              onClick={() => void playWhat("pattern")}
            >
              <PlayIcon className="size-3 fill-current" aria-hidden="true" />
              {messages.topbar.playPattern}
            </PlainButton>
          </HoverTip>
          <TeSilk>play · space</TeSilk>
        </div>

        <div className="flex flex-col items-center gap-1 max-md:hidden">
          <HoverTip id="playSong">
            <PlainButton
              type="button"
              className={teKeycap(playingMark === "song" ? "orange" : "light", key)}
              onClick={() => void playWhat("song")}
            >
              <PlayIcon className="size-3 fill-current" aria-hidden="true" />
              {messages.topbar.playSong}
            </PlainButton>
          </HoverTip>
          <TeSilk>song</TeSilk>
        </div>

        <div className="flex flex-col items-center gap-1">
          <HoverTip id="stop">
            <PlainButton
              type="button"
              className={teKeycap("dark", key)}
              onClick={() => void stopPlayback()}
              aria-label={messages.topbar.stopAria}
            >
              <SquareIcon className="size-3 fill-current" aria-hidden="true" />
              {messages.topbar.stop}
            </PlainButton>
          </HoverTip>
          <TeSilk>stop</TeSilk>
        </div>

        <div className="flex flex-col items-center gap-1 max-md:hidden">
          <HoverTip id="loop">
            <TogglePrimitive
              pressed={loop}
              onPressedChange={setLoop}
              aria-label={messages.topbar.loopAria}
              className={teKeycap("dark", `group ${key}`)}
            >
              <TePressedLed />
              <RepeatIcon className="size-3" aria-hidden="true" />
              {messages.topbar.loop}
            </TogglePrimitive>
          </HoverTip>
          <TeSilk>loop</TeSilk>
        </div>

        <div className="flex flex-col items-center gap-1 max-md:hidden">
          <HoverTip id="focus">
            <TogglePrimitive
              pressed={focus}
              onPressedChange={setFocus}
              aria-label={messages.topbar.focusAria}
              className={teKeycap("dark", `group ${key}`)}
            >
              <TePressedLed />
              <TargetIcon className="size-3" aria-hidden="true" />
              {messages.topbar.focus}
            </TogglePrimitive>
          </HoverTip>
          <TeSilk>focus</TeSilk>
        </div>
      </fieldset>

      <Separator orientation="vertical" className="hidden h-7 bg-te-ink/25 md:block" />

      <div className="hidden lg:inline-flex flex-col items-center gap-1">
        <LcdReadout
          label="BPM"
          value={Math.round(bpm)}
          min={40}
          max={240}
          step={1}
          defaultValue={96}
          tone="orange"
          size="sm"
          aria-label="Global Tempo BPM"
          onValueChange={(next) => {
            editModel((draft) => {
              draft.bpm = Math.max(40, Math.min(240, Math.round(next)));
            });
          }}
        />
        <TeSilk>tempo</TeSilk>
      </div>

      <div className="hidden sm:flex flex-col items-center gap-1">
        <NowPlayingBar />
        <TeSilk>now playing</TeSilk>
      </div>
    </div>
  );
}
