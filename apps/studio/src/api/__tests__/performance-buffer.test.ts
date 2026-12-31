import { describe, expect, it } from "vitest";
import {
  LOW_VELOCITY_THRESHOLD,
  MAX_LISTENING_WINDOW_MS,
  PERFORMANCE_WINDOW_MS,
  PerformanceBuffer,
} from "@/api/performance-buffer";

describe("PerformanceBuffer", () => {
  it("prunes events older than the 60s rolling window", () => {
    let clock = 100_000;
    const buf = new PerformanceBuffer(() => clock);
    buf.recordNote(36, 100, true, 1, "midi", clock);
    clock += PERFORMANCE_WINDOW_MS + 1000;
    buf.recordNote(39, 95, true, 1, "midi", clock);

    const log = buf.getRecentLog({ lastSeconds: 60 });
    expect(log.events).toHaveLength(1);
    expect(log.events[0]?.pad).toBe("A1");
  });

  it("thins rapid noisy CC streams while preserving reversals and endpoints", () => {
    const clock = 10_000;
    const buf = new PerformanceBuffer(() => clock);
    expect(buf.recordCc(74, 50, 1, "midi", clock)).toBe(true);
    // Tiny step within 30ms is dropped
    expect(buf.recordCc(74, 51, 1, "midi", clock + 10)).toBe(false);
    // Large delta >= 3 is kept
    expect(buf.recordCc(74, 56, 1, "midi", clock + 15)).toBe(true);
    // Direction reversal is kept even with delta 1
    expect(buf.recordCc(74, 55, 1, "midi", clock + 20)).toBe(true);
    // Endpoint 0 or 127 is always kept
    expect(buf.recordCc(74, 0, 1, "midi", clock + 25)).toBe(true);
    expect(buf.recordCc(74, 127, 1, "midi", clock + 28)).toBe(true);

    const log = buf.getRecentLog({ lastSeconds: 10, includeCC: true });
    expect(log.events.map((e) => e.val)).toEqual([50, 56, 55, 0, 127]);
    expect(buf.getRecentLog({ lastSeconds: 10, includeCC: false }).events).toHaveLength(0);
  });

  it("computes clocked timing offsets, jitter, 16-step grid, and low-velocity warnings", () => {
    // 120 BPM → 1/16 step = 125ms, 1 beat = 500ms
    let clock = 50_000;
    const buf = new PerformanceBuffer(() => clock);
    buf.recordTransport(true, 120, clock);
    const session = buf.createListeningSession({ durationBars: 1, bpm: 120, countInBars: 0 });
    expect(session.durationMs).toBe(2000);

    // 4 quarter-note kicks at steps 0, 4, 8, 12 with +10ms, +20ms, +10ms, +20ms drag
    buf.recordNote(36, 110, true, 1, "midi", session.startedAtMs + 10);
    buf.recordNote(36, 18, true, 1, "midi", session.startedAtMs + 520); // low velocity < 25
    buf.recordNote(36, 100, true, 1, "midi", session.startedAtMs + 1010);
    buf.recordNote(36, 95, true, 1, "midi", session.startedAtMs + 1520);

    clock = session.endsAtMs;
    const snap = buf.analyzeTiming({ sessionId: session.id, deviceBpm: 120 });
    expect(snap.clockSource).toBe("device_clock");
    expect(snap.bpm).toBe(120);
    expect(snap.totalHits).toBe(4);
    expect(snap.avgOffsetMs).toBe(15);
    expect(snap.jitterMs).toBe(5);
    expect(snap.lowVelocityThreshold).toBe(LOW_VELOCITY_THRESHOLD);
    expect(snap.lowVelocityHits).toBe(1);
    expect(snap.lowVelocityPads).toEqual(["A."]);
    expect(snap.stepGrid16?.[0]).toBe(1);
    expect(snap.stepGrid16?.[4]).toBe(1);
    expect(snap.stepGrid16?.[8]).toBe(1);
    expect(snap.stepGrid16?.[12]).toBe(1);
  });

  it("falls back to free_ioi analysis when no clock or session BPM is present", () => {
    let clock = 20_000;
    const buf = new PerformanceBuffer(() => clock);
    buf.recordNote(36, 100, true, 1, "midi", clock);
    buf.recordNote(36, 100, true, 1, "midi", clock + 500);
    buf.recordNote(36, 100, true, 1, "midi", clock + 1000);
    clock += 1100;

    const snap = buf.analyzeTiming({ lastSeconds: 5 });
    expect(snap.clockSource).toBe("free_ioi");
    expect(snap.avgOffsetMs).toBeNull();
    expect(snap.stepGrid16).toBeNull();
    expect(snap.avgIoiMs).toBe(500);
    expect(snap.ioiStdMs).toBe(0);
  });

  it("clamps listening windows to <=20s so MCP RPC calls stay within the 30s timeout", () => {
    const buf = new PerformanceBuffer(() => 10_000);
    const session = buf.createListeningSession({ durationBars: 8, bpm: 60, countInBars: 2 });
    expect(session.durationMs).toBe(MAX_LISTENING_WINDOW_MS);
  });
});
