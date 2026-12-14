import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Ep133Unit } from "@/components/beat/Ep133Unit";
import { RenameTrackDialog } from "@/components/beat/RenameTrackDialog";
import { STEP_CELL_BASE_CLS, STEP_PRESSED_CLASS, StepGrid } from "@/components/beat/StepGrid";
import { PERFORMANCE_HIDE_CLS } from "@/components/shell/ViewLayout";
import { StudioToastRegion, studioToaster, studioToastQueue, toastDuration } from "@/components/ui/toast";
import { useI18nStore } from "@/stores/i18n-store";

const SOURCES = import.meta.glob(["../../../**/*.{ts,tsx}", "!**/__tests__/**", "!**/generated/**"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

async function flushFrames() {
  await act(async () => {
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
  });
}

describe("audit fix 1: track rename dialog (no window.prompt)", () => {
  beforeEach(() => {
    useI18nStore.setState({ locale: "en" });
    if (!Element.prototype.getAnimations) {
      Element.prototype.getAnimations = () => [];
    }
  });
  afterEach(() => cleanup());

  it("no studio source calls the blocking browser dialogs Electron does not support", () => {
    expect(Object.keys(SOURCES).length).toBeGreaterThan(50);
    const offenders = Object.entries(SOURCES)
      .filter(([, text]) => /window\.(prompt|confirm|alert)\s*\(|(^|[^\w.])(prompt|alert)\s*\(/m.test(text))
      .map(([file]) => file);
    expect(offenders).toEqual([]);
  });

  it("opens with the current name focused and selected", async () => {
    render(<RenameTrackDialog name="kick" onConfirm={() => {}} onCancel={() => {}} />);
    await flushFrames();
    const input = screen.getByRole("textbox", { hidden: true }) as HTMLInputElement;
    expect(input).toHaveValue("kick");
    expect(document.activeElement).toBe(input);
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe(4);
  });

  it("Enter confirms the new name", async () => {
    const onConfirm = vi.fn();
    render(<RenameTrackDialog name="kick" onConfirm={onConfirm} onCancel={() => {}} />);
    await flushFrames();
    const input = screen.getByRole("textbox", { hidden: true });
    fireEvent.change(input, { target: { value: "bd2" } });
    fireEvent.submit(input.closest("form") as HTMLFormElement);
    expect(onConfirm).toHaveBeenCalledWith("bd2");
  });

  it("Escape cancels without renaming", async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<RenameTrackDialog name="kick" onConfirm={onConfirm} onCancel={onCancel} />);
    await flushFrames();
    fireEvent.keyDown(screen.getByRole("textbox", { hidden: true }), { key: "Escape" });
    expect(onCancel).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("does not accept an empty or invalid name", async () => {
    const onConfirm = vi.fn();
    render(<RenameTrackDialog name="kick" onConfirm={onConfirm} onCancel={() => {}} />);
    await flushFrames();
    const input = screen.getByRole("textbox", { hidden: true });
    const form = input.closest("form") as HTMLFormElement;
    fireEvent.change(input, { target: { value: "   " } });
    expect(screen.getByRole("button", { name: "Rename", hidden: true })).toBeDisabled();
    fireEvent.submit(form);
    fireEvent.change(input, { target: { value: "bad name" } });
    expect(screen.getByRole("alert", { hidden: true })).toBeInTheDocument();
    fireEvent.submit(form);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("stays closed when no track is being renamed", () => {
    render(<RenameTrackDialog name={null} onConfirm={() => {}} onCancel={() => {}} />);
    expect(screen.queryByRole("textbox", { hidden: true })).toBeNull();
  });
});

describe("audit fixes 3+4: step cell focus/playhead styling and press feedback", () => {
  beforeEach(() => {
    useI18nStore.setState({ locale: "en" });
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("focus and playhead use different properties and colours, with no colour fade", () => {
    const tokens = STEP_CELL_BASE_CLS.split(/\s+/);
    expect(tokens).not.toContain("transition-colors");
    expect(tokens).toContain("transition-none");
    expect(tokens).toContain("focus-visible:outline-te-blue");
    expect(tokens).toContain("focus-visible:outline-offset-2");
    expect(tokens).toContain("[&.playhead]:shadow-[0_0_0_2px_var(--color-te-orange)]");
    expect(tokens.some((t) => t.startsWith("[&.playhead]:outline"))).toBe(false);
  });

  it("pointerdown marks the cell pressed immediately and release clears it", () => {
    render(<StepGrid />);
    const cell = document.querySelector<HTMLButtonElement>('button[data-step="0"]');
    expect(cell).not.toBeNull();
    if (!cell) return;
    expect(cell.className).toContain("transition-none");
    fireEvent.pointerDown(cell, { button: 0, clientX: 5, clientY: 5 });
    expect(cell.classList.contains(STEP_PRESSED_CLASS)).toBe(true);
    fireEvent.pointerUp(document);
    expect(document.querySelectorAll(`.${STEP_PRESSED_CLASS}`)).toHaveLength(0);
  });

  it("pointer leaving or cancelling clears the pressed state", () => {
    render(<StepGrid />);
    const cell = document.querySelector<HTMLButtonElement>('button[data-step="1"]');
    if (!cell) throw new Error("no step cell");
    fireEvent.pointerDown(cell, { button: 0, clientX: 5, clientY: 5 });
    fireEvent.pointerLeave(cell);
    expect(cell.classList.contains(STEP_PRESSED_CLASS)).toBe(false);
    fireEvent.pointerDown(cell, { button: 0, clientX: 5, clientY: 5 });
    fireEvent.pointerCancel(document);
    expect(cell.classList.contains(STEP_PRESSED_CLASS)).toBe(false);
  });
});

describe("audit fix 5: toast reading time", () => {
  afterEach(() => {
    studioToastQueue.dismiss();
    cleanup();
  });

  it("scales with characters, floors at 4 s and caps at 15 s", () => {
    expect(toastDuration("success", "已儲存")).toBe(4000);
    // 56 chars → 0.5 + 56/4.5 = 12.94 s
    expect(toastDuration("info", "字".repeat(56))).toBe(12944);
    expect(toastDuration("info", "字".repeat(200))).toBe(15000);
  });

  it("errors never auto-dismiss", () => {
    expect(toastDuration("error", "x")).toBe(Number.POSITIVE_INFINITY);
    studioToaster.error("invalidTrackName");
    const newest = studioToastQueue.toasts()[0];
    expect(newest?.type).toBe("error");
    expect(newest?.duration).toBe(Number.POSITIVE_INFINITY);
  });

  it("Escape dismisses the newest error toast", () => {
    render(<StudioToastRegion />);
    studioToaster.error("invalidTrackName");
    expect(studioToastQueue.toasts().some((t) => t.type === "error")).toBe(true);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(studioToastQueue.toasts().some((t) => t.type === "error")).toBe(false);
  });
});

describe("audit fixes 2+6: inspector slot and performance-mode rows", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useI18nStore.setState({ locale: "en" });
    useI18nStore.getState().setMode("beginner");
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ ok: true, result: {} }) }),
    );
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("beginner inspector is a fixed-height slot that hover only refills", () => {
    render(<Ep133Unit />);
    const slot = document.querySelector('[data-slot="ep133-inspector"]');
    expect(slot).not.toBeNull();
    expect(slot).toHaveAttribute("data-empty", "true");
    expect(slot?.className).toContain("h-[9.5rem]");
    expect(slot?.className).toContain("overflow-y-auto");
    fireEvent.mouseEnter(screen.getByRole("button", { name: "Timing / Correct" }));
    const after = document.querySelector('[data-slot="ep133-inspector"]');
    expect(after).toBe(slot);
    expect(after).not.toHaveAttribute("data-empty");
    expect(screen.getByText("TIMING / CORRECT")).toBeInTheDocument();
  });

  it("performance mode CSS hides the status and legend rows that sit under the unit", () => {
    render(<Ep133Unit />);
    expect(document.querySelector('[data-slot="ep133-status-row"]')).not.toBeNull();
    expect(document.querySelector('[data-slot="ep133-legend-row"]')).not.toBeNull();
    const tokens = PERFORMANCE_HIDE_CLS.split(" ");
    expect(tokens).toContain("[&_[data-slot=ep133-status-row]]:hidden");
    expect(tokens).toContain("[&_[data-slot=ep133-legend-row]]:hidden");
  });
});
