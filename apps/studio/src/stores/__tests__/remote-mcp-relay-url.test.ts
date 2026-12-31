import { beforeEach, describe, expect, it, vi } from "vitest";

const KEY = "koii-studio.remoteMcpRelayUrl";
const OURS = "https://ep133-mcp-relay.info-vulture-studio.workers.dev";

async function freshRelayUrl(): Promise<string> {
  vi.resetModules();
  const { useRemoteMcpStore } = await import("@/stores/remote-mcp-store");
  return useRemoteMcpStore.getState().relayUrl;
}

describe("remote MCP relay URL default", () => {
  beforeEach(() => window.localStorage.clear());

  it("defaults to this fork's relay", async () => {
    expect(await freshRelayUrl()).toBe(OURS);
  });

  it.each([
    "https://mcp.ep133.app",
    "https://mcp.ep133.app/",
    "https://ep133-mcp-relay.loosandzzz.workers.dev",
  ])("moves a stored upstream relay (%s) to this fork's relay", async (legacy) => {
    window.localStorage.setItem(KEY, legacy);
    expect(await freshRelayUrl()).toBe(OURS);
    expect(window.localStorage.getItem(KEY)).toBe(OURS);
  });

  it("keeps a relay the user typed themselves", async () => {
    window.localStorage.setItem(KEY, "http://127.0.0.1:8787");
    expect(await freshRelayUrl()).toBe("http://127.0.0.1:8787");
  });

  it("defaults allowDeviceWrites to false (fail-closed) until explicitly enabled", async () => {
    vi.resetModules();
    const { useRemoteMcpStore } = await import("@/stores/remote-mcp-store");
    expect(useRemoteMcpStore.getState().allowDeviceWrites).toBe(false);

    window.localStorage.setItem("koii-studio.remoteMcpAllowDeviceWrites", "1");
    vi.resetModules();
    const enabled = await import("@/stores/remote-mcp-store");
    expect(enabled.useRemoteMcpStore.getState().allowDeviceWrites).toBe(true);
  });
});
