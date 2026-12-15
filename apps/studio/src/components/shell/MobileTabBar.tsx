import { PlainButton } from "@ep133/ui/button";
import { VIEW_NAV } from "@/components/shell/Sidebar";
import { useI18n } from "@/stores/i18n-store";
import { useStudioStore } from "@/stores/studio-store";

/**
 * Phone-only bottom navigation (below the md breakpoint). On desktop the sidebar's tab list does
 * the same job. Plain nav buttons rather than a second tab list, so there is only one set of tabs.
 */
export function MobileTabBar() {
  const { messages } = useI18n();
  const view = useStudioStore((s) => s.view);
  const setView = useStudioStore((s) => s.setView);
  return (
    <nav
      data-slot="mobile-tab-bar"
      aria-label={messages.nav.workspaceViews}
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {VIEW_NAV.map(({ id, icon: Icon }) => {
        const active = view === id;
        return (
          <PlainButton
            key={id}
            type="button"
            data-mobile-tab={id}
            aria-current={active ? "page" : undefined}
            onClick={() => setView(id)}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-0 py-1 font-mono text-[10px] font-bold cursor-pointer ${
              active ? "bg-te-ink text-paper" : "text-te-ink-2"
            }`}
          >
            <Icon className="size-5 shrink-0" aria-hidden="true" />
            <span className="max-w-full truncate">{messages.nav[id]}</span>
          </PlainButton>
        );
      })}
    </nav>
  );
}
