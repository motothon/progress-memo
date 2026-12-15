import { afterEach, describe, expect, it, vi } from "vitest";
import { getTodayLocalDate } from "@/app/localDate";

describe("getTodayLocalDate", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("formats the system local date as YYYY-MM-DD", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 3));
    expect(getTodayLocalDate()).toBe("2026-11-03");
  });
});