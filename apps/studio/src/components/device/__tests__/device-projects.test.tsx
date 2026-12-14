import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DeviceProjectsPanel } from "@/components/device/DeviceProjectsPanel";
import { buildFixturePpak } from "@/domain/device-projects/__fixtures__/build-fixture";
import { useI18nStore } from "@/stores/i18n-store";

async function openFixture(container: HTMLElement) {
  const input = container.querySelector('input[type="file"]') as HTMLInputElement | null;
  if (!input) throw new Error("no file input");
  const file = new File([buildFixturePpak() as Uint8Array<ArrayBuffer>], "fixture.ppak");
  fireEvent.change(input, { target: { files: [file] } });
  await waitFor(() => expect(screen.getByTestId("device-projects-grid")).toBeInTheDocument());
}

describe("DeviceProjectsPanel", () => {
  beforeEach(() => {
    window.localStorage.clear();
    Element.prototype.getAnimations = () => [];
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("opens an official .ppak offline and shows a read-only grid without touching the network", async () => {
    useI18nStore.getState().setLocale("en");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const { container } = render(<DeviceProjectsPanel />);
    await openFixture(container);
    expect(screen.getByText(/Official TE pak/)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Project 1" })).toHaveAttribute("aria-selected", "true");
    const grid = screen.getByTestId("device-projects-grid");
    // Scene 1 is selected by default: A01 has two pads with notes; B–D are empty.
    expect(within(grid).getAllByRole("row")).toHaveLength(2);
    expect(within(grid).queryAllByRole("textbox")).toHaveLength(0);
    expect(screen.getByTestId("device-projects-unparsed")).toHaveTextContent(/settings/);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("shows the zh-TW dry-run label and never offers a restore button", async () => {
    useI18nStore.getState().setLocale("zh-TW");
    const { container } = render(<DeviceProjectsPanel />);
    await openFixture(container);
    fireEvent.click(screen.getByRole("button", { name: /^A01/ }));
    expect(screen.getAllByText("演練，不會寫入").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: /^還原$|^Restore$/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "產生演練報告" }));
    const report = await screen.findByTestId("device-projects-dry-run");
    expect(report).toHaveTextContent("/projects/P01.tar");
    expect(report).toHaveTextContent("先讀出存檔");
  });
});
