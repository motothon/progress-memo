import { afterEach, describe, expect, it } from "vitest";
import { getTodayLocalDate, setTodayOverride } from "@/domain/clock";

describe("clock", () => {
  afterEach(() => {
    setTodayOverride(undefined);
  });

  it("returns override when set", () => {
    setTodayOverride("2026-05-01");
    expect(getTodayLocalDate()).toBe("2026-05-01");
  });
});