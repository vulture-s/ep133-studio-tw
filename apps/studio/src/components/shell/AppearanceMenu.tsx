import { PlainButton } from "@ep133/ui/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@ep133/ui/popover";
import { SegmentedControl, SegmentedControlItem } from "@ep133/ui/segmented-control";
import { Slider } from "@ep133/ui/slider";
import { PaletteIcon } from "lucide-react";
import { useId } from "react";
import {
  isThemePreference,
  useAppearanceStore,
  ZOOM_DEFAULT,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STEP,
} from "@/stores/appearance-store";
import { useI18n } from "@/stores/i18n-store";

const toPercent = (zoom: number) => Math.round(zoom * 100);

/** Sidebar entry: theme (light / dark / system) and whole-app zoom (90%–160%). */
export function AppearanceMenu({ collapsed }: { collapsed: boolean }) {
  const { messages } = useI18n();
  const m = messages.appearance;
  const theme = useAppearanceStore((s) => s.theme);
  const setTheme = useAppearanceStore((s) => s.setTheme);
  const zoom = useAppearanceStore((s) => s.zoom);
  const setZoom = useAppearanceStore((s) => s.setZoom);
  const zoomLabelId = useId();

  return (
    <Popover>
      <PopoverTrigger
        aria-label={m.open}
        title={m.title}
        className={`border-transparent bg-transparent shadow-none text-te-ink-2 hover:bg-paper/75 hover:text-te-ink ${
          collapsed ? "w-full justify-center px-1.5" : "w-full justify-start px-2"
        }`}
      >
        <PaletteIcon className="size-3.5 shrink-0" aria-hidden="true" />
        <span className={collapsed ? "sr-only" : "truncate"}>{m.title}</span>
      </PopoverTrigger>
      <PopoverContent side="right" align="end" className="w-64 space-y-3">
        <PopoverTitle>{m.title}</PopoverTitle>

        <div className="space-y-1.5">
          <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-te-muted">
            {m.theme}
          </div>
          <SegmentedControl
            size="sm"
            variant="dark"
            aria-label={m.theme}
            value={theme}
            onValueChange={(next) => {
              if (isThemePreference(next)) setTheme(next);
            }}
            className="w-full flex-nowrap"
          >
            <SegmentedControlItem value="light" className="flex-1">
              {m.themeLight}
            </SegmentedControlItem>
            <SegmentedControlItem value="dark" className="flex-1">
              {m.themeDark}
            </SegmentedControlItem>
            <SegmentedControlItem value="system" className="flex-1">
              {m.themeSystem}
            </SegmentedControlItem>
          </SegmentedControl>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span
              id={zoomLabelId}
              className="font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-te-muted"
            >
              {m.zoom}
            </span>
            <PlainButton
              type="button"
              onClick={() => setZoom(ZOOM_DEFAULT)}
              title={m.zoomReset}
              aria-label={m.zoomReset}
              className="cursor-pointer rounded-sm px-1 font-num text-[11px] font-bold text-te-ink hover:bg-paper-2"
            >
              {toPercent(zoom)}%
            </PlainButton>
          </div>
          <Slider
            aria-labelledby={zoomLabelId}
            value={toPercent(zoom)}
            min={toPercent(ZOOM_MIN)}
            max={toPercent(ZOOM_MAX)}
            step={toPercent(ZOOM_STEP)}
            onValueChange={(percent) => setZoom(percent / 100)}
          />
          <div className="font-mono text-[10px] text-te-muted">{m.zoomHint}</div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
