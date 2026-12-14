import { describe, expect, it } from "vitest";
import { deriveStatus } from "@/domain/deriveStatus";

describe("deriveStatus", () => {
  it("returns not_started at 0", () => {
    expect(deriveStatus(0)).toBe("not_started");
  });

  it("returns in_progress at 1 and 99", () => {
    expect(deriveStatus(1)).toBe("in_progress");
    expect(deriveStatus(99)).toBe("in_progress");
  });

  it("returns complete at 100", () => {
    expect(deriveStatus(100)).toBe("complete");
  });

  it("throws for -1 and 101", () => {
    expect(() => deriveStatus(-1)).toThrow(RangeError);
    expect(() => deriveStatus(101)).toThrow(RangeError);
  });

  it("throws for non-integer values", () => {
    expect(() => deriveStatus(12.5)).toThrow(RangeError);
  });
});