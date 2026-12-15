import { PlainButton } from "@ep133/ui/button";
import { Tabs, TabsIndicator, TabsList, TabsTab } from "@ep133/ui/tabs";
import { Maximize2Icon, Minimize2Icon } from "lucide-react";
import type * as React from "react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { PanelResizeHandle } from "@/components/shell/PanelResizeHandle";
import { SampleBankBody } from "@/components/shell/SampleBankDrawer";
import { ModuleCard } from "@/components/ui/module-card";
import { useI18n } from "@/stores/i18n-store";
import { MODULE_CATALOG, type ModuleId, useLayoutStore, type ViewId } from "@/stores/layout-store";
import {
  clampUnitColumnWidth,
  maxUnitColumnWidth,
  UNIT_COLUMN_DEFAULT,
  UNIT_COLUMN_MIN,
  UNIT_COLUMN_STEP,
  UNIT_COLUMN_STEP_LARGE,
  usePanelSizeStore,
} from "@/stores/panel-size-store";

/** EP-133 body aspect ratio (width / height), see packages/hardware ep133-unit.tsx. */
const UNIT_ASPECT = 176 / 240;
const UNIT_COLUMN_ID = "beat-unit-column";

/** Track an element's content-box width without re-rendering on every pixel during drags. */
function useElementWidth<T extends HTMLElement>(): [React.RefCallback<T>, number] {
  const [width, setWidth] = useState(0);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: T | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const w = Math.round(entries[0]?.contentRect.width ?? 0);
      setWidth((prev) => (prev === w ? prev : w));
    });
    ro.observe(el);
    observer.current = ro;
  }, []);
  return [ref, width];
}

/**
 * Performance mode hides the workbench status + legend rows (and the beginner
 * inspector slot) under the unit, so the fit hook gives that height to the body.
 * The keys strip stays. Leaving the mode unmounts this wrapper, restoring them.
 */
export const PERFORMANCE_HIDE_CLS =
  "[&_[data-slot=ep133-status-row]]:hidden [&_[data-slot=ep133-legend-row]]:hidden [&_[data-slot=ep133-inspector]]:hidden";

/**
 * Performance mode: size the EP-133 body so the whole card content fits the
 * available height without scrolling. Writes a CSS variable straight onto the
 * wrapper so resizing the window never re-renders the React tree.
 */
function usePerformanceFit(active: boolean) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!active || !wrap) return;
    let raf = 0;
    let passes = 0;
    const fitUnit = () => {
      raf = 0;
      const unit = wrap.querySelector<HTMLElement>("section[aria-label]");
      const content = wrap.firstElementChild as HTMLElement | null;
      if (!unit || !content) return;
      const availW = wrap.clientWidth;
      const availH = wrap.clientHeight;
      if (availW <= 0 || availH <= 0) return;
      const extra = Math.max(0, content.offsetHeight - unit.offsetHeight);
      const byHeight = Math.floor((availH - extra) * UNIT_ASPECT);
      const width = Math.max(200, Math.min(availW, byHeight));
      const next = `${width}px`;
      if (wrap.style.getPropertyValue("--ep133-unit-max-w") !== next) {
        wrap.style.setProperty("--ep133-unit-max-w", next);
        // The controls below the unit can re-wrap at the new width; settle in a couple of passes.
        if (passes++ < 3) raf = requestAnimationFrame(fitUnit);
      }
    };
    const schedule = () => {
      passes = 0;
      if (!raf) raf = requestAnimationFrame(fitUnit);
    };
    fitUnit();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    ro?.observe(wrap);
    window.addEventListener("resize", schedule);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("resize", schedule);
      wrap.style.removeProperty("--ep133-unit-max-w");
    };
  }, [active]);
  return wrapRef;
}

export interface ViewLayoutProps {
  view: ViewId;
  renderModule: (id: ModuleId) => React.ReactNode;
}

type SoundsSubTab = "studio" | "bank" | "packs";

export function ViewLayout({ view, renderModule }: ViewLayoutProps) {
  const { messages } = useI18n();
  const editing = useLayoutStore((s) => s.editing);
  const viewState = useLayoutStore((s) => s.views[view]);
  const moveModule = useLayoutStore((s) => s.moveModule);
  const setModuleSpan = useLayoutStore((s) => s.setModuleSpan);
  const toggleCollapse = useLayoutStore((s) => s.toggleCollapse);
  const hideModule = useLayoutStore((s) => s.hideModule);

  const [soundsTab, setSoundsTab] = useState<SoundsSubTab>("studio");

  const storedUnitWidth = usePanelSizeStore((s) => s.unitColumnWidth);
  const setUnitColumnWidth = usePanelSizeStore((s) => s.setUnitColumnWidth);
  const resetUnitColumnWidth = usePanelSizeStore((s) => s.resetUnitColumnWidth);
  const performanceStored = usePanelSizeStore((s) => s.performanceMode);
  const setPerformanceMode = usePanelSizeStore((s) => s.setPerformanceMode);
  const togglePerformanceMode = usePanelSizeStore((s) => s.togglePerformanceMode);
  const [beatRowRef, beatRowWidth] = useElementWidth<HTMLDivElement>();
  const unitColumnRef = useRef<HTMLDivElement | null>(null);
  const performanceButtonRef = useRef<HTMLButtonElement | null>(null);
  const refocusPerformanceButton = useRef(false);

  const performance =
    performanceStored &&
    view === "beat" &&
    !editing &&
    viewState.order.includes("ep-unit") &&
    !viewState.hidden.includes("ep-unit");
  const performanceFitRef = usePerformanceFit(performance);

  useEffect(() => {
    if (!performance) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape" || ev.defaultPrevented) return;
      ev.preventDefault();
      refocusPerformanceButton.current = true;
      setPerformanceMode(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [performance, setPerformanceMode]);

  // The card moves to a different place in the tree when the mode flips; keep keyboard focus on the toggle.
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-run when the mode flips
  useEffect(() => {
    if (!refocusPerformanceButton.current) return;
    refocusPerformanceButton.current = false;
    performanceButtonRef.current?.focus();
  }, [performance]);

  const unitColumnMax = maxUnitColumnWidth(beatRowWidth);
  const unitColumnWidth = clampUnitColumnWidth(storedUnitWidth, unitColumnMax);
  const previewUnitColumnWidth = useCallback((w: number) => {
    unitColumnRef.current?.style.setProperty("--beat-unit-col-w", `${w}px`);
  }, []);

  const visibleIds = viewState.order.filter((id) => !viewState.hidden.includes(id));

  const renderCard = (
    id: ModuleId,
    extra?: {
      unconstrained?: boolean;
      className?: string;
      bodyClassName?: string;
      forceExpanded?: boolean;
      headerRight?: React.ReactNode;
      wrapBody?: (body: React.ReactNode) => React.ReactNode;
    },
  ) => {
    const idx = visibleIds.indexOf(id);
    if (idx === -1) return null;
    const meta = MODULE_CATALOG[id];
    const localized = messages.modules[id];
    const span = viewState.spans[id] ?? meta.defaultSpan;
    const collapsed = extra?.forceExpanded ? false : Boolean(viewState.collapsed[id]);
    const body = renderModule(id);

    return (
      <ModuleCard
        key={id}
        id={id}
        index={meta.index}
        title={localized.title}
        subtitle={localized.subtitle}
        span={span}
        collapsed={collapsed}
        editing={editing}
        canMoveUp={idx > 0}
        canMoveDown={idx < visibleIds.length - 1}
        unconstrained={extra?.unconstrained}
        className={extra?.className}
        bodyClassName={extra?.bodyClassName}
        headerRight={extra?.headerRight}
        onMove={(dir) => moveModule(view, id, dir)}
        onSpanChange={(nextSpan) => setModuleSpan(view, id, nextSpan)}
        onToggleCollapse={extra?.forceExpanded ? undefined : () => toggleCollapse(view, id)}
        onHide={() => hideModule(view, id)}
      >
        {extra?.wrapBody ? extra.wrapBody(body) : body}
      </ModuleCard>
    );
  };

  if (editing) {
    return (
      <div data-view={view} className="view-grid grid grid-cols-12 gap-3 p-3">
        {visibleIds.map((id) => renderCard(id))}
      </div>
    );
  }

  if (view === "beat") {
    const hasUnit = visibleIds.includes("ep-unit");
    const hasEditor = visibleIds.includes("editor");
    const hasPatterns = visibleIds.includes("patterns");

    const performanceLabel = performance
      ? messages.panelSize.exitPerformance
      : messages.panelSize.enterPerformance;
    const performanceButton = (
      <PlainButton
        ref={performanceButtonRef}
        type="button"
        aria-label={performanceLabel}
        title={performanceLabel}
        aria-pressed={performance}
        data-slot="performance-toggle"
        onClick={() => {
          refocusPerformanceButton.current = true;
          // Max size: also take the whole screen where the browser allows it (desktop, Android,
          // iPad). iPhone Safari has no element fullscreen; the fixed overlay still fills the page.
          const root = document.documentElement;
          if (!performance && root.requestFullscreen && !document.fullscreenElement) {
            root.requestFullscreen().catch(() => {});
          } else if (performance && document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
          }
          togglePerformanceMode();
        }}
        className="inline-flex size-5 items-center justify-center rounded-xs text-te-muted hover:bg-paper-3 hover:text-te-ink aria-pressed:text-te-orange"
      >
        {performance ? (
          <Minimize2Icon className="size-3.5" aria-hidden="true" />
        ) : (
          <Maximize2Icon className="size-3.5" aria-hidden="true" />
        )}
      </PlainButton>
    );

    if (performance) {
      return (
        <div
          data-view={view}
          data-performance-mode="true"
          className={`fixed inset-0 z-40 flex min-h-0 min-w-0 flex-col overflow-hidden bg-paper p-1 pt-[max(0.25rem,env(safe-area-inset-top))] pb-[max(0.25rem,env(safe-area-inset-bottom))] sm:p-2 ${PERFORMANCE_HIDE_CLS}`}
        >
          {renderCard("ep-unit", {
            unconstrained: true,
            forceExpanded: true,
            className: "min-h-0 flex-1",
            bodyClassName: "flex min-h-0 flex-col overflow-hidden",
            headerRight: performanceButton,
            wrapBody: (body) => (
              <div ref={performanceFitRef} data-slot="performance-fit" className="min-h-0 w-full flex-1">
                {body}
              </div>
            ),
          })}
        </div>
      );
    }

    return (
      <div
        data-view={view}
        className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto p-3 min-[920px]:overflow-hidden"
      >
        <div
          ref={beatRowRef}
          className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 min-[920px]:flex-row min-[920px]:items-stretch"
        >
          {hasUnit ? (
            <div
              ref={unitColumnRef}
              id={UNIT_COLUMN_ID}
              data-slot="beat-unit-column"
              style={
                {
                  "--beat-unit-col-w": `${unitColumnWidth}px`,
                  "--ep133-unit-max-w": "none",
                } as React.CSSProperties
              }
              className="flex w-full min-h-0 flex-col gap-3 min-[920px]:w-(--beat-unit-col-w) min-[920px]:shrink-0 min-[920px]:overflow-y-auto thin-scroll"
            >
              {renderCard("ep-unit", {
                unconstrained: true,
                className: "shrink-0",
                headerRight: performanceButton,
              })}
              {hasPatterns
                ? renderCard("patterns", {
                    unconstrained: true,
                    className: "min-h-[150px] flex-1",
                    bodyClassName: "flex min-h-0 flex-col",
                  })
                : null}
            </div>
          ) : null}

          {hasUnit && hasEditor ? (
            <PanelResizeHandle
              value={unitColumnWidth}
              min={UNIT_COLUMN_MIN}
              max={unitColumnMax}
              step={UNIT_COLUMN_STEP}
              largeStep={UNIT_COLUMN_STEP_LARGE}
              label={messages.panelSize.resizeUnitColumn}
              hint={messages.panelSize.resizeHint}
              controls={UNIT_COLUMN_ID}
              className="hidden min-[920px]:block -mx-3 w-3"
              onPreview={previewUnitColumnWidth}
              onCommit={setUnitColumnWidth}
              onReset={() => {
                resetUnitColumnWidth();
                previewUnitColumnWidth(clampUnitColumnWidth(UNIT_COLUMN_DEFAULT, unitColumnMax));
              }}
            />
          ) : null}

          {hasEditor || (!hasUnit && hasPatterns) ? (
            <div className="flex w-full min-h-0 min-w-0 flex-1 flex-col gap-3">
              {hasEditor
                ? renderCard("editor", {
                    unconstrained: true,
                    className: "min-h-0 flex-1",
                    bodyClassName: "flex min-h-0 flex-col",
                  })
                : null}
              {!hasUnit && hasPatterns
                ? renderCard("patterns", {
                    unconstrained: true,
                    className: "shrink-0 max-h-[260px]",
                    bodyClassName: "flex min-h-0 flex-col",
                  })
                : null}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  if (view === "song") {
    const hasParts = visibleIds.includes("parts");
    const hasSong = visibleIds.includes("song");
    const hasExport = visibleIds.includes("export");

    return (
      <div
        data-view={view}
        className={`flex min-h-0 flex-1 flex-col gap-3 overflow-auto p-3 ${
          soundsTab === "packs" ? "xl:overflow-hidden" : "lg:overflow-hidden"
        }`}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row lg:items-stretch">
          {hasParts ? (
            <div className="flex w-full min-h-0 flex-col lg:w-[272px] lg:shrink-0">
              {renderCard("parts", {
                unconstrained: true,
                className: "min-h-0 flex-1",
                bodyClassName: "flex min-h-0 flex-col",
              })}
            </div>
          ) : null}

          {hasSong || hasExport ? (
            <div className="flex w-full min-h-0 min-w-0 flex-1 flex-col gap-3">
              {hasSong ? renderCard("song", { unconstrained: true, className: "min-h-0 flex-1" }) : null}
              {hasExport ? renderCard("export", { unconstrained: true, className: "shrink-0" }) : null}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  if (view === "sounds") {
    return (
      <div
        data-view={view}
        className={`flex min-h-0 flex-1 flex-col gap-3 overflow-auto p-3 ${
          soundsTab === "packs" ? "xl:overflow-hidden" : "lg:overflow-hidden"
        }`}
      >
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
          <Tabs
            value={soundsTab}
            onValueChange={(next) => {
              if (next) setSoundsTab(next as SoundsSubTab);
            }}
          >
            <TabsList aria-label={messages.nav.sounds}>
              {(["studio", "bank", "packs"] as const).map((tab) => (
                <TabsTab key={tab} value={tab}>
                  {messages.soundsTabs[tab]}
                </TabsTab>
              ))}
              <TabsIndicator />
            </TabsList>
          </Tabs>
        </div>

        {soundsTab === "studio" ? (
          <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row lg:items-stretch">
            {visibleIds.includes("pads") ? (
              <div className="flex w-full min-h-0 flex-col lg:w-[376px] lg:shrink-0">
                {renderCard("pads", { unconstrained: true, className: "min-h-0 flex-1" })}
              </div>
            ) : null}
            {visibleIds.includes("designer") ? (
              <div className="flex w-full min-h-0 min-w-0 flex-1 flex-col">
                {renderCard("designer", { unconstrained: true, className: "min-h-0 flex-1" })}
              </div>
            ) : null}
          </div>
        ) : soundsTab === "bank" ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-sm border border-line bg-paper">
            <SampleBankBody embedded />
          </div>
        ) : (
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.85fr)_minmax(280px,0.85fr)]">
            {visibleIds.includes("sample-library")
              ? renderCard("sample-library", { unconstrained: true, className: "min-h-0 flex-1" })
              : null}
            {visibleIds.includes("packs")
              ? renderCard("packs", { unconstrained: true, className: "min-h-0 flex-1" })
              : null}
          </div>
        )}
      </div>
    );
  }

  if (view === "device") {
    return (
      <div
        data-view={view}
        className={`flex min-h-0 flex-1 flex-col gap-3 overflow-auto p-3 ${
          soundsTab === "packs" ? "xl:overflow-hidden" : "lg:overflow-hidden"
        }`}
      >
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-2 lg:auto-rows-fr">
          {visibleIds.map((id) => renderCard(id, { unconstrained: true, className: "min-h-0" }))}
        </div>
      </div>
    );
  }

  if (view === "learn") {
    const singleVisible = visibleIds.length === 1;
    return (
      <div
        data-view={view}
        className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-auto p-3 lg:overflow-hidden"
      >
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-2 lg:auto-rows-fr">
          {visibleIds.map((id) =>
            renderCard(id, {
              unconstrained: true,
              className: singleVisible ? "min-h-0 lg:col-span-2" : "min-h-0",
              bodyClassName: "flex min-h-0 flex-col",
            }),
          )}
        </div>
      </div>
    );
  }

  return (
    <div data-view={view} className="view-grid grid grid-cols-12 gap-3 p-3">
      {visibleIds.map((id) => renderCard(id))}
    </div>
  );
}
