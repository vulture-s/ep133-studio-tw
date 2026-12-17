import { Button, PlainButton } from "@ep133/ui/button";
import {
  BotIcon,
  LibraryIcon,
  MenuIcon,
  PanelRightCloseIcon,
  PanelRightOpenIcon,
  RotateCcwIcon,
} from "lucide-react";
import { LiveStripBar } from "@/components/shell/LiveStripBar";
import { MobileMoreMenu } from "@/components/shell/MobileMoreMenu";
import { VIEW_NAV } from "@/components/shell/Sidebar";
import { TransportControls } from "@/components/shell/TransportControls";
import { TeLed, TeSilk, teKeycap } from "@/components/shell/te-key";
import { useI18n } from "@/stores/i18n-store";
import { useLayoutStore } from "@/stores/layout-store";
import { useRemoteMcpStore } from "@/stores/remote-mcp-store";
import { useSampleBankStore } from "@/stores/sample-bank-store";
import { useStudioStore } from "@/stores/studio-store";

export interface TopbarProps {
  onOpenMobileNav?: () => void;
}

export function Topbar({ onOpenMobileNav }: TopbarProps) {
  const { messages } = useI18n();
  const view = useStudioStore((s) => s.view);

  const sampleBankOpen = useSampleBankStore((s) => s.open);
  const toggleSampleBank = useSampleBankStore((s) => s.toggleOpen);
  const catalog = useSampleBankStore((s) => s.catalog);
  const mcpOpen = useRemoteMcpStore((s) => s.open);
  const toggleMcp = useRemoteMcpStore((s) => s.toggleOpen);
  const mcpStatus = useRemoteMcpStore((s) => s.status);

  const editing = useLayoutStore((s) => s.editing);
  const toggleEditing = useLayoutStore((s) => s.toggleEditing);
  const hiddenModules = useLayoutStore((s) => s.views[view].hidden);
  const showModule = useLayoutStore((s) => s.showModule);
  const resetView = useLayoutStore((s) => s.resetView);

  const sampleCount = catalog?.samples.length ?? 222;
  const viewIndex = Math.max(
    0,
    VIEW_NAV.findIndex((v) => v.id === view),
  );

  return (
    <header className="sticky top-0 z-30 border-b border-te-ink bg-te-chassis">
      <div className="flex min-h-11 flex-nowrap items-center justify-between gap-2 px-2 py-1 md:min-h-[52px] md:gap-3 md:px-3">
        <div className="flex min-w-0 items-center gap-2">
          {onOpenMobileNav ? (
            <PlainButton
              type="button"
              onClick={onOpenMobileNav}
              aria-label={messages.sidebar.openMenu}
              className={teKeycap("dark", "min-h-11 min-w-11 md:hidden")}
            >
              <MenuIcon className="size-5" aria-hidden="true" />
            </PlainButton>
          ) : null}
          <div className="hidden min-w-0 items-center gap-1.5 sm:flex" data-slot="view-plate">
            <span className="inline-flex h-5 min-w-6 items-center justify-center rounded-[2px] bg-te-ink px-1 font-num text-[11px] font-bold text-te-white">
              {String(viewIndex + 1).padStart(2, "0")}
            </span>
            <div className="flex min-w-0 flex-col leading-none">
              <span className="truncate font-mono text-[12px] font-bold uppercase tracking-[0.08em] text-te-ink">
                {messages.nav[view]}
              </span>
              <span className="mt-0.5 hidden font-mono text-[8px] font-semibold uppercase tracking-[0.14em] text-te-muted md:block">
                {view}
              </span>
            </div>
          </div>
        </div>

        <TransportControls />

        <MobileMoreMenu />

        <div className="hidden shrink-0 items-start justify-end gap-1.5 md:flex">
          <div className="flex flex-col items-center gap-1">
            <PlainButton
              type="button"
              className={teKeycap(mcpOpen ? "orange" : "dark", "h-7 px-2.5")}
              onClick={() => toggleMcp()}
              aria-label={messages.topbar.remoteMcpAria}
            >
              <TeLed
                state={
                  mcpStatus === "connected"
                    ? "good"
                    : mcpStatus === "connecting"
                      ? "warn"
                      : mcpStatus === "error"
                        ? "error"
                        : "off"
                }
              />
              <BotIcon className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{messages.topbar.remoteMcp}</span>
            </PlainButton>
            <TeSilk>remote</TeSilk>
          </div>
          {view === "beat" ? (
            <div className="flex flex-col items-center gap-1">
              <PlainButton
                type="button"
                className={teKeycap(sampleBankOpen ? "orange" : "dark", "h-7 px-2.5")}
                onClick={() => toggleSampleBank()}
                aria-label={messages.topbar.sampleBankAria}
              >
                <LibraryIcon className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{messages.topbar.sampleBank}</span>
                <span className="rounded-[2px] bg-te-screen px-1 font-num text-[10px] font-bold text-te-screen-orange">
                  {sampleCount}
                </span>
                {sampleBankOpen ? (
                  <PanelRightCloseIcon className="size-3.5 shrink-0 opacity-75" aria-hidden="true" />
                ) : (
                  <PanelRightOpenIcon className="size-3.5 shrink-0 opacity-75" aria-hidden="true" />
                )}
              </PlainButton>
              <TeSilk>samples</TeSilk>
            </div>
          ) : null}
        </div>
      </div>

      <LiveStripBar />

      {editing ? (
        <div
          data-slot="layout-edit-bar"
          className="flex flex-wrap items-center justify-between gap-2 border-t border-te-ink/25 bg-te-orange-soft px-3 py-1.5 text-xs"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-te-ink">
              {messages.topbar.layoutEdit} · {view.toUpperCase()}
            </span>
            {hiddenModules.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[11px] text-te-ink-2">{messages.topbar.hidden}</span>
                {hiddenModules.map((id) => (
                  <Button key={id} size="sm" variant="outline" onClick={() => showModule(view, id)}>
                    + {messages.modules[id].title}
                  </Button>
                ))}
              </div>
            ) : (
              <span className="text-[11px] text-te-ink-2">{messages.topbar.layoutHint}</span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="default" onClick={() => resetView(view)}>
              <RotateCcwIcon className="size-3" aria-hidden="true" />
              {messages.topbar.resetView}
            </Button>
            <Button size="sm" variant="dark" onClick={toggleEditing}>
              {messages.topbar.done}
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
