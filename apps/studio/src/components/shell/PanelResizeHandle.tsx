import { cn } from "@ep133/ui/cn";
import type * as React from "react";
import { useEffect, useRef } from "react";

export interface PanelResizeHandleProps {
  value: number;
  min: number;
  max: number;
  step: number;
  largeStep: number;
  label: string;
  hint?: string;
  controls?: string;
  className?: string;
  /** Called on every animation frame while dragging. Should touch the DOM directly, not React state. */
  onPreview: (width: number) => void;
  /** Called once when a drag ends, and on every keyboard step. */
  onCommit: (width: number) => void;
  onReset: () => void;
}

/**
 * Vertical splitter (`role="separator"`) that resizes the panel on its left.
 * Dragging uses pointer capture and coalesces moves into one rAF per frame; the
 * parent applies the width through a CSS variable so no React render happens
 * until the pointer is released.
 */
export function PanelResizeHandle({
  value,
  min,
  max,
  step,
  largeStep,
  label,
  hint,
  controls,
  className,
  onPreview,
  onCommit,
  onReset,
}: PanelResizeHandleProps) {
  const drag = useRef<{ pointerId: number; startX: number; startWidth: number; width: number } | null>(null);
  const frame = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (frame.current != null) cancelAnimationFrame(frame.current);
    },
    [],
  );

  const clamp = (w: number) => Math.round(Math.min(max, Math.max(min, w)));

  const onPointerDown = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (ev.button !== 0) return;
    ev.preventDefault();
    ev.currentTarget.setPointerCapture?.(ev.pointerId);
    drag.current = { pointerId: ev.pointerId, startX: ev.clientX, startWidth: value, width: value };
    document.body.dataset.panelResizing = "true";
  };

  const onPointerMove = (ev: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.pointerId !== ev.pointerId) return;
    d.width = clamp(d.startWidth + (ev.clientX - d.startX));
    if (frame.current != null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      if (drag.current) onPreview(drag.current.width);
    });
  };

  const endDrag = (ev: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.pointerId !== ev.pointerId) return;
    drag.current = null;
    if (frame.current != null) {
      cancelAnimationFrame(frame.current);
      frame.current = null;
    }
    ev.currentTarget.releasePointerCapture?.(ev.pointerId);
    delete document.body.dataset.panelResizing;
    onPreview(d.width);
    if (d.width !== d.startWidth) onCommit(d.width);
  };

  const onKeyDown = (ev: React.KeyboardEvent<HTMLDivElement>) => {
    const delta = ev.shiftKey ? largeStep : step;
    let next: number | null = null;
    switch (ev.key) {
      case "ArrowLeft":
      case "ArrowDown":
        next = value - delta;
        break;
      case "ArrowRight":
      case "ArrowUp":
        next = value + delta;
        break;
      case "PageDown":
        next = value - largeStep;
        break;
      case "PageUp":
        next = value + largeStep;
        break;
      case "Home":
        next = min;
        break;
      case "End":
        next = max;
        break;
      case "Enter":
        ev.preventDefault();
        onReset();
        return;
      default:
        return;
    }
    ev.preventDefault();
    ev.stopPropagation();
    const clamped = clamp(next);
    onPreview(clamped);
    if (clamped !== value) onCommit(clamped);
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: an <hr> cannot be focusable/interactive; WAI-ARIA window splitter pattern uses role="separator".
    <div
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={label}
      aria-description={hint}
      aria-controls={controls}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      title={hint ? `${label}\n${hint}` : label}
      data-slot="panel-resize-handle"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      onDoubleClick={onReset}
      onKeyDown={onKeyDown}
      className={cn(
        "group relative shrink-0 cursor-col-resize touch-none select-none outline-none",
        "focus-visible:[&>span]:bg-te-orange",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-2 left-1/2 w-[3px] -translate-x-1/2 rounded-full bg-transparent transition-colors group-hover:bg-line-strong group-active:bg-te-orange"
      />
    </div>
  );
}
