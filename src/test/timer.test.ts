import { describe, expect, it } from "vitest";
import { IDLE_LIMIT_MS, activeSeconds, fmtDuration, isIdle } from "@/lib/timer";

describe("work timer", () => {
  it("stops after 15 minutes without activity", () => {
    expect(isIdle(IDLE_LIMIT_MS - 1, 0)).toBe(false);
    expect(isIdle(15 * 60 * 1000, 0)).toBe(true);
  });
  it("idle time is not counted as work", () => {
    // started at 0, last moved at 10 min, now 25 min → 10 min worked
    expect(activeSeconds(0, 25 * 60_000, 10 * 60_000)).toBe(600);
    // still active → counts until now
    expect(activeSeconds(0, 5 * 60_000, 4 * 60_000)).toBe(300);
  });
  it("formats as hh:mm:ss", () => {
    expect(fmtDuration(3725)).toBe("01:02:05");
  });
});
