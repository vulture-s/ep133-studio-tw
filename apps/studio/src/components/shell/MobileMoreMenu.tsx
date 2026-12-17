import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@ep133/ui/menu";
import {
  BotIcon,
  CheckIcon,
  LibraryIcon,
  MoreHorizontalIcon,
  PlayIcon,
  RepeatIcon,
  TargetIcon,
} from "lucide-react";
import { teKeycap } from "@/components/shell/te-key";
import { pick } from "@/i18n";
import { useI18n } from "@/stores/i18n-store";
import { useRemoteMcpStore } from "@/stores/remote-mcp-store";
import { useSampleBankStore } from "@/stores/sample-bank-store";
import { useStudioStore } from "@/stores/studio-store";

/**
 * Phone-only "…" menu: everything the desktop topbar shows beyond Pattern / Stop
 * (Song, Loop, Focus, Remote MCP, Sample Bank), so the topbar fits on one row.
 */
export function MobileMoreMenu() {
  const { messages, locale } = useI18n();
  const view = useStudioStore((s) => s.view);
  const playingMark = useStudioStore((s) => s.playingMark);
  const playWhat = useStudioStore((s) => s.playWhat);
  const loop = useStudioStore((s) => s.loop);
  const setLoop = useStudioStore((s) => s.setLoop);
  const focus = useStudioStore((s) => s.focus);
  const setFocus = useStudioStore((s) => s.setFocus);
  const toggleMcp = useRemoteMcpStore((s) => s.toggleOpen);
  const mcpStatus = useRemoteMcpStore((s) => s.status);
  const toggleSampleBank = useSampleBankStore((s) => s.toggleOpen);

  const check = (on: boolean) =>
    on ? <CheckIcon className="size-4 shrink-0 text-te-orange" aria-hidden="true" /> : null;
  const row = "min-h-11 text-[12px]";

  return (
    <Menu>
      <MenuTrigger
        data-slot="mobile-more-menu"
        aria-label={pick(locale, { en: "More controls", zhCN: "更多控制", zhTW: "更多控制" })}
        className={teKeycap("dark", "min-h-11 min-w-11 px-2 md:hidden")}
      >
        <MoreHorizontalIcon className="size-5" aria-hidden="true" />
      </MenuTrigger>
      <MenuContent align="end" className="min-w-52">
        <MenuItem className={row} onClick={() => void playWhat("song")}>
          <span className="flex items-center gap-2">
            <PlayIcon className="size-4" aria-hidden="true" />
            {messages.topbar.playSong}
          </span>
          {check(playingMark === "song")}
        </MenuItem>
        <MenuItem className={row} onClick={() => setLoop(!loop)}>
          <span className="flex items-center gap-2">
            <RepeatIcon className="size-4" aria-hidden="true" />
            {messages.topbar.loop}
          </span>
          {check(loop)}
        </MenuItem>
        <MenuItem className={row} onClick={() => setFocus(!focus)}>
          <span className="flex items-center gap-2">
            <TargetIcon className="size-4" aria-hidden="true" />
            {messages.topbar.focus}
          </span>
          {check(focus)}
        </MenuItem>
        <MenuSeparator />
        <MenuItem className={row} onClick={() => toggleMcp()}>
          <span className="flex items-center gap-2">
            <BotIcon className="size-4" aria-hidden="true" />
            {messages.topbar.remoteMcp}
          </span>
          <span
            className={`inline-block size-2 shrink-0 rounded-full ${
              mcpStatus === "connected" ? "bg-good" : mcpStatus === "error" ? "bg-te-red" : "bg-te-muted"
            }`}
            aria-hidden="true"
          />
        </MenuItem>
        {view === "beat" ? (
          <MenuItem className={row} onClick={() => toggleSampleBank()}>
            <span className="flex items-center gap-2">
              <LibraryIcon className="size-4" aria-hidden="true" />
              {messages.topbar.sampleBank}
            </span>
          </MenuItem>
        ) : null}
      </MenuContent>
    </Menu>
  );
}
