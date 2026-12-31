import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getStudioTransport, setStudioTransport } from "@/api/client";
import { getPerformanceBuffer } from "@/api/performance-buffer";
import { executeRemoteMcpTool } from "@/api/remote-mcp-bridge";
import type { StudioTransport } from "@/api/transport";
import { useEditorStore } from "@/stores/editor-store";
import { useSampleBankStore } from "@/stores/sample-bank-store";
import { useStudioStore } from "@/stores/studio-store";

describe("executeRemoteMcpTool", () => {
  let originalTransport: StudioTransport;
  let mockCommand: ReturnType<typeof vi.fn>;
  let mockGetState: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    originalTransport = getStudioTransport();
    mockCommand = vi.fn().mockResolvedValue("ok");
    mockGetState = vi.fn().mockResolvedValue({
      connection: { connected: true, port: "simulator", channel: 1, simulated: true, listening: false },
      ports: ["simulator", "EP-133 MIDI"],
      port_error: null,
      playing: null,
      library: {
        patterns: [{ name: "groove", text: "@bpm 120\n\nkick: x...x...x...x...\n", bpm: 120, beats: 4 }],
        songs: [{ name: "track1", arrangement: "groove x2", bpm: 120, beats: 8 }],
      },
      kit: { aliases: { kick: "A." }, custom: {}, pads: [] },
      activity: [],
      pass: null,
    });

    setStudioTransport({
      mode: "browser",
      command: mockCommand as unknown as StudioTransport["command"],
      getState: mockGetState as unknown as StudioTransport["getState"],
      listenEvents: () => () => {},
      exportScore: vi.fn() as unknown as StudioTransport["exportScore"],
      fetchSampleWav: vi.fn() as unknown as StudioTransport["fetchSampleWav"],
    });
  });

  afterEach(() => {
    setStudioTransport(originalTransport);
    vi.restoreAllMocks();
  });

  it("blocks hardware write tools when allowDeviceWrites is false", async () => {
    await expect(
      executeRemoteMcpTool("set_pad", { pad: "A.", sound: 10 }, { allowDeviceWrites: false }),
    ).rejects.toThrow("Hardware Write Protection is off");

    await expect(
      executeRemoteMcpTool("make_kit", { style: "808", upload: true }, { allowDeviceWrites: false }),
    ).rejects.toThrow("Hardware Write Protection is off");

    // Non-uploading make_kit stays allowed
    await executeRemoteMcpTool("make_kit", { style: "808", upload: false }, { allowDeviceWrites: false });
    expect(mockCommand).toHaveBeenCalledWith("kit", { style: "808" });
  });

  it("saves pattern, syncs editor store, and refreshes studio state", async () => {
    const loadPatternSpy = vi.fn();
    const refreshSpy = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(useEditorStore, "getState").mockReturnValue({
      ...useEditorStore.getState(),
      loadPattern: loadPatternSpy,
    });
    vi.spyOn(useStudioStore, "getState").mockReturnValue({
      ...useStudioStore.getState(),
      refreshState: refreshSpy,
    });

    const result = await executeRemoteMcpTool("save_pattern", {
      name: "techno",
      text: "@bpm 128\nkick: x...x...x...x...",
    });

    expect(result).toBe("ok");
    expect(mockCommand).toHaveBeenCalledWith("save_pattern", {
      name: "techno",
      text: "@bpm 128\nkick: x...x...x...x...",
    });
    expect(loadPatternSpy).toHaveBeenCalledWith("techno", "@bpm 128\nkick: x...x...x...x...");
    expect(refreshSpy).toHaveBeenCalledTimes(1);
  });

  it("queries and updates built-in sample bank store", async () => {
    const ensureLoaded = vi.fn().mockResolvedValue(undefined);
    const selectKit = vi.fn();
    const assignPadSample = vi.fn();
    const clearPadOverride = vi.fn();

    vi.spyOn(useSampleBankStore, "getState").mockReturnValue({
      ...useSampleBankStore.getState(),
      activeKitId: "808-kit",
      padOverrides: { "A.": "kick_808_boom" },
      catalog: {
        version: 1,
        kits: [
          {
            id: "808-kit",
            name: "808 Kit",
            nameZh: "808 鼓组",
            description: "Classic 808",
            descriptionZh: "经典 808",
            roles: {},
            pads: {},
          },
        ],
        samples: [
          {
            id: "kick_808_boom",
            name: "808 Boom",
            category: "kicks",
            file: "kicks/808-boom.mp3",
            source: "cc0",
            license: "CC0-1.0",
            gain: 1,
            duration: 0.42,
            tags: ["808", "sub"],
          },
        ],
      },
      ensureLoaded,
      selectKit,
      assignPadSample,
      clearPadOverride,
    });

    const listRes = (await executeRemoteMcpTool("list_sample_bank", {
      category: "kicks",
      search: "boom",
    })) as { totalSamples: number; samples: Array<{ id: string }> };
    expect(listRes.totalSamples).toBe(1);
    expect(listRes.samples[0]?.id).toBe("kick_808_boom");

    await executeRemoteMcpTool("select_kit", { kit_id: "808-kit" });
    expect(selectKit).toHaveBeenCalledWith("808-kit");

    await executeRemoteMcpTool("assign_pad_sample", { pad: "A.", sample_id: "kick_808_boom" });
    expect(assignPadSample).toHaveBeenCalledWith("A.", "kick_808_boom");

    await executeRemoteMcpTool("assign_pad_sample", { pad: "A.", sample_id: null });
    expect(clearPadOverride).toHaveBeenCalledWith("A.");
  });

  it("exposes read-only live performance monitoring tools even when device writes are blocked", async () => {
    const buf = getPerformanceBuffer();
    buf.reset();
    buf.recordNote(36, 110, true, 1, "midi");
    buf.recordNote(39, 15, true, 1, "midi");
    buf.recordCc(74, 88, 1, "midi");

    const log = (await executeRemoteMcpTool(
      "get_live_performance_log",
      { last_seconds: 15 },
      { allowDeviceWrites: false },
    )) as { events: Array<{ type: string }> };
    expect(log.events.length).toBe(3);

    const analysis = (await executeRemoteMcpTool(
      "analyze_timing_snapshot",
      { last_seconds: 15 },
      { allowDeviceWrites: false },
    )) as { totalHits: number; lowVelocityHits: number; lowVelocityPads: string[] };
    expect(analysis.totalHits).toBe(2);
    expect(analysis.lowVelocityHits).toBe(1);
    expect(analysis.lowVelocityPads).toEqual(["A1"]);

    const started = (await executeRemoteMcpTool(
      "start_listening_window",
      { duration_seconds: 4, wait_for_complete: false },
      { allowDeviceWrites: false },
    )) as { status: string; session: { durationMs: number } };
    expect(started.status).toBe("listening");
    expect(started.session.durationMs).toBe(4000);

    const telemetry = (await executeRemoteMcpTool(
      "get_device_telemetry_status",
      {},
      { allowDeviceWrites: false },
    )) as { connected: boolean; bufferedEvents: number; activeListeningSession: { id: string } | null };
    expect(telemetry.connected).toBe(true);
    expect(telemetry.bufferedEvents).toBe(3);
    expect(telemetry.activeListeningSession).not.toBeNull();
    buf.reset();
  });
});
