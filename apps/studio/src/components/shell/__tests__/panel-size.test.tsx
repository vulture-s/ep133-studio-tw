import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ViewLayout } from "@/components/shell/ViewLayout";
import { useI18nStore } from "@/stores/i18n-store";
import { type ModuleId, useLayoutStore } from "@/stores/layout-store";
import {
  clampUnitColumnWidth,
  EDITOR_MIN_WIDTH,
  maxUnitColumnWidth,
  UNIT_COLUMN_ABS_MAX,
  UNIT_COLUMN_DEFAULT,
  UNIT_COLUMN_MIN,
  UNIT_COLUMN_STORAGE_KEY,
  usePanelSizeStore,
} from "@/stores/panel-size-store";

function renderModule(id: ModuleId) {
  if (id === "ep-unit") {
    return (
      <div data-testid="unit-body">
        <section aria-label="unit" />
      </div>
    );
  }
  return <div data-testid={`${id}-body`}>{id}</div>;
}

function renderBeat() {
  return render(<ViewLayout view="beat" renderModule={renderModule} />);
}

function separator() {
  return screen.getByRole("separator");
}

beforeEach(() => {
  window.localStorage.clear();
  useI18nStore.getState().setLocale("en");
  useLayoutStore.setState({ editing: false });
  useLayoutStore.getState().resetView("beat");
  usePanelSizeStore.getState().reload();
});

afterEach(() => {
  cleanup();
});

describe("panel-size store", () => {
  it("clamps the column width to its bounds", () => {
    expect(clampUnitColumnWidth(10)).toBe(UNIT_COLUMN_MIN);
    expect(clampUnitColumnWidth(99999)).toBe(UNIT_COLUMN_ABS_MAX);
    expect(clampUnitColumnWidth(Number.NaN)).toBe(UNIT_COLUMN_DEFAULT);
    expect(clampUnitColumnWidth(900, 700)).toBe(700);
    // A window too narrow for any growth still allows the minimum.
    expect(clampUnitColumnWidth(900, 100)).toBe(UNIT_COLUMN_MIN);
  });

  it("keeps the step editor usable when computing the maximum", () => {
    expect(maxUnitColumnWidth(0)).toBe(UNIT_COLUMN_ABS_MAX);
    expect(maxUnitColumnWidth(1400)).toBe(1400 - EDITOR_MIN_WIDTH - 12);
    expect(maxUnitColumnWidth(600)).toBe(UNIT_COLUMN_MIN);
    expect(maxUnitColumnWidth(5000)).toBe(UNIT_COLUMN_ABS_MAX);
  });

  it("persists the width under the koii-studio. prefix and reloads it", () => {
    usePanelSizeStore.getState().setUnitColumnWidth(612.4);
    expect(UNIT_COLUMN_STORAGE_KEY.startsWith("koii-studio.")).toBe(true);
    expect(window.localStorage.getItem(UNIT_COLUMN_STORAGE_KEY)).toBe("612");

    usePanelSizeStore.setState({ unitColumnWidth: UNIT_COLUMN_DEFAULT });
    usePanelSizeStore.getState().reload();
    expect(usePanelSizeStore.getState().unitColumnWidth).toBe(612);

    usePanelSizeStore.getState().setUnitColumnWidth(5);
    expect(window.localStorage.getItem(UNIT_COLUMN_STORAGE_KEY)).toBe(String(UNIT_COLUMN_MIN));

    window.localStorage.setItem(UNIT_COLUMN_STORAGE_KEY, "garbage");
    usePanelSizeStore.getState().reload();
    expect(usePanelSizeStore.getState().unitColumnWidth).toBe(UNIT_COLUMN_DEFAULT);

    window.localStorage.setItem(UNIT_COLUMN_STORAGE_KEY, "50000");
    usePanelSizeStore.getState().reload();
    expect(usePanelSizeStore.getState().unitColumnWidth).toBe(UNIT_COLUMN_ABS_MAX);

    usePanelSizeStore.getState().resetUnitColumnWidth();
    expect(window.localStorage.getItem(UNIT_COLUMN_STORAGE_KEY)).toBeNull();
    expect(usePanelSizeStore.getState().unitColumnWidth).toBe(UNIT_COLUMN_DEFAULT);
  });
});

describe("EP-133 column resize handle", () => {
  it("exposes window-splitter ARIA", () => {
    renderBeat();
    const handle = separator();
    expect(handle).toHaveAttribute("aria-orientation", "vertical");
    expect(handle).toHaveAttribute("aria-valuenow", String(UNIT_COLUMN_DEFAULT));
    expect(handle).toHaveAttribute("aria-valuemin", String(UNIT_COLUMN_MIN));
    expect(handle).toHaveAttribute("aria-valuemax", String(UNIT_COLUMN_ABS_MAX));
    expect(handle).toHaveAttribute("aria-controls", "beat-unit-column");
    expect(handle).toHaveAttribute("tabindex", "0");
    expect(handle).toHaveAccessibleName("Drag to resize the EP-133 column");
    const column = document.getElementById("beat-unit-column");
    expect(column?.style.getPropertyValue("--beat-unit-col-w")).toBe(`${UNIT_COLUMN_DEFAULT}px`);
  });

  it("adjusts with the keyboard and persists each step", () => {
    renderBeat();
    const handle = separator();
    handle.focus();

    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(handle).toHaveAttribute("aria-valuenow", String(UNIT_COLUMN_DEFAULT + 16));
    expect(window.localStorage.getItem(UNIT_COLUMN_STORAGE_KEY)).toBe(String(UNIT_COLUMN_DEFAULT + 16));

    fireEvent.keyDown(handle, { key: "ArrowRight", shiftKey: true });
    expect(handle).toHaveAttribute("aria-valuenow", String(UNIT_COLUMN_DEFAULT + 16 + 64));

    fireEvent.keyDown(handle, { key: "ArrowLeft" });
    expect(handle).toHaveAttribute("aria-valuenow", String(UNIT_COLUMN_DEFAULT + 64));

    fireEvent.keyDown(handle, { key: "End" });
    expect(handle).toHaveAttribute("aria-valuenow", String(UNIT_COLUMN_ABS_MAX));
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(handle).toHaveAttribute("aria-valuenow", String(UNIT_COLUMN_ABS_MAX));

    fireEvent.keyDown(handle, { key: "Home" });
    expect(handle).toHaveAttribute("aria-valuenow", String(UNIT_COLUMN_MIN));
    fireEvent.keyDown(handle, { key: "ArrowLeft" });
    expect(handle).toHaveAttribute("aria-valuenow", String(UNIT_COLUMN_MIN));
    expect(window.localStorage.getItem(UNIT_COLUMN_STORAGE_KEY)).toBe(String(UNIT_COLUMN_MIN));
    expect(document.getElementById("beat-unit-column")?.style.getPropertyValue("--beat-unit-col-w")).toBe(
      `${UNIT_COLUMN_MIN}px`,
    );
  });

  it("double-click restores the default width and clears storage", () => {
    usePanelSizeStore.getState().setUnitColumnWidth(700);
    renderBeat();
    const handle = separator();
    expect(handle).toHaveAttribute("aria-valuenow", "700");
    fireEvent.doubleClick(handle);
    expect(handle).toHaveAttribute("aria-valuenow", String(UNIT_COLUMN_DEFAULT));
    expect(window.localStorage.getItem(UNIT_COLUMN_STORAGE_KEY)).toBeNull();
  });

  it("is not rendered when the step editor is hidden", () => {
    useLayoutStore.getState().hideModule("beat", "editor");
    renderBeat();
    expect(screen.queryByRole("separator")).not.toBeInTheDocument();
  });
});

describe("performance mode", () => {
  it("shows only the EP-133 card and restores layout and collapse state on exit", () => {
    // Pre-existing collapse state that must survive the round trip.
    useLayoutStore.getState().toggleCollapse("beat", "ep-unit");
    useLayoutStore.getState().toggleCollapse("beat", "patterns");
    const before = structuredClone(useLayoutStore.getState().views.beat);

    renderBeat();
    expect(screen.queryByTestId("unit-body")).not.toBeInTheDocument(); // collapsed
    expect(screen.getByTestId("editor-body")).toBeInTheDocument();

    const toggle = screen.getByRole("button", { name: "Performance mode" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(toggle);

    expect(usePanelSizeStore.getState().performanceMode).toBe(true);
    expect(document.querySelector("[data-performance-mode='true']")).toBeInTheDocument();
    expect(screen.getByTestId("unit-body")).toBeInTheDocument(); // forced open
    expect(screen.queryByTestId("editor-body")).not.toBeInTheDocument();
    expect(document.querySelector("[data-module='patterns']")).not.toBeInTheDocument();
    expect(screen.queryByRole("separator")).not.toBeInTheDocument();
    const exitButton = screen.getByRole("button", { name: "Exit performance mode (Esc)" });
    expect(exitButton).toHaveAttribute("aria-pressed", "true");
    expect(exitButton).toHaveFocus();
    // The persisted layout was never touched.
    expect(useLayoutStore.getState().views.beat).toEqual(before);

    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });

    expect(usePanelSizeStore.getState().performanceMode).toBe(false);
    expect(document.querySelector("[data-performance-mode='true']")).not.toBeInTheDocument();
    expect(screen.getByTestId("editor-body")).toBeInTheDocument();
    expect(screen.queryByTestId("unit-body")).not.toBeInTheDocument(); // collapsed again
    expect(document.querySelector("[data-module='patterns']")).toHaveAttribute("data-collapsed", "true");
    expect(useLayoutStore.getState().views.beat).toEqual(before);
    expect(screen.getByRole("button", { name: "Performance mode" })).toHaveFocus();
  });

  it("toggles back with the same button and is not persisted", () => {
    renderBeat();
    fireEvent.click(screen.getByRole("button", { name: "Performance mode" }));
    expect(screen.queryByTestId("editor-body")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Exit performance mode (Esc)" }));
    expect(screen.getByTestId("editor-body")).toBeInTheDocument();
    expect(screen.getByRole("separator")).toBeInTheDocument();

    usePanelSizeStore.getState().setPerformanceMode(true);
    usePanelSizeStore.getState().reload();
    expect(usePanelSizeStore.getState().performanceMode).toBe(false);
    for (let i = 0; i < window.localStorage.length; i++) {
      expect(window.localStorage.getItem(window.localStorage.key(i) ?? "")).not.toContain("performance");
    }
  });
});
