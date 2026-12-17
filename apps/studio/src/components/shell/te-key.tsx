import { cn } from "@ep133/ui/cn";
import type * as React from "react";

/**
 * Shell chrome drawn in the EP-133's own hardware language: keycaps (dark / light / orange),
 * a small LED above or beside the cap, and grey silkscreen lettering under it.
 */

export type TeKeyTone = "dark" | "light" | "orange";

const KEYCAP_BASE =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap select-none rounded-[3px] border font-mono text-[10.5px] font-bold uppercase tracking-[0.06em] cursor-pointer outline-none transition-[transform,box-shadow,filter] duration-75 shadow-[inset_0_-2px_0_rgba(0,0,0,0.28),0_1px_0_rgba(0,0,0,0.18)] active:translate-y-px active:shadow-[inset_0_-1px_0_rgba(0,0,0,0.28)] focus-visible:ring-2 focus-visible:ring-te-orange/50 disabled:opacity-45 disabled:pointer-events-none";

const KEYCAP_TONE: Record<TeKeyTone, string> = {
  dark: "border-te-ink bg-te-pad text-te-pad-text hover:brightness-125",
  light: "border-te-grey-dark bg-te-line-soft text-te-ink hover:brightness-105",
  orange: "border-te-ink bg-te-orange text-te-white hover:brightness-105",
};

export function teKeycap(tone: TeKeyTone, className?: string): string {
  return cn(KEYCAP_BASE, KEYCAP_TONE[tone], className);
}

export type TeLedState = "off" | "on" | "good" | "warn" | "error";

const LED_STATE: Record<TeLedState, string> = {
  off: "bg-te-deck",
  on: "bg-te-orange shadow-[0_0_5px_1px_var(--color-te-orange)]",
  good: "bg-good shadow-[0_0_5px_1px_var(--color-good)]",
  warn: "bg-te-orange animate-pulse motion-reduce:animate-none",
  error: "bg-te-red shadow-[0_0_5px_1px_var(--color-te-red)]",
};

export function TeLed({ state, className }: { state: TeLedState; className?: string }) {
  return (
    <span
      data-led={state}
      aria-hidden="true"
      className={cn("inline-block size-1.5 shrink-0 rounded-full", LED_STATE[state], className)}
    />
  );
}

/** LED for Base UI toggles: lights from the toggle's own `data-pressed`, so it never drifts. */
export function TePressedLed({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block size-1.5 shrink-0 rounded-full bg-te-deck group-data-[pressed]:bg-te-orange group-data-[pressed]:shadow-[0_0_5px_1px_var(--color-te-orange)]",
        className,
      )}
    />
  );
}

/** Grey silkscreen caption printed under a key (desktop only; phones keep the bar to one row). */
export function TeSilk({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none hidden font-mono text-[8px] leading-none font-semibold uppercase tracking-[0.14em] text-te-muted md:block",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Section heading in silkscreen style: small caps label followed by a hairline rule. */
export function TeRuleLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center gap-1.5 px-1", className)}>
      <span className="shrink-0 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-te-muted">
        {children}
      </span>
      <span className="h-px flex-1 bg-te-ink/25" aria-hidden="true" />
    </div>
  );
}
