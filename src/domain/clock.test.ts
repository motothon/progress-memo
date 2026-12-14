import { afterEach, describe, expect, it, vi } from "vitest";
import { getTodayLocalDate, setTodayOverride } from "@/domain/clock";

describe("clock", () => {
  afterEach(() => {
    setTodayOverride(undefined);
    vi.useRealTimers();
  });

  it("returns override when set", () => {
    setTodayOverride("2026-05-01");
    expect(getTodayLocalDate()).toBe("2026-05-01");
  });

  it("formats the system local date as YYYY-MM-DD", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 3));
    expect(getTodayLocalDate()).toBe("2026-11-03");
  });
});