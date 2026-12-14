import { describe, expect, it } from "vitest";
import { compareWbsNo, sortWbsItems } from "@/domain/wbsOrder";

describe("compareWbsNo", () => {
  it("orders numeric segments", () => {
    expect(compareWbsNo("3.2", "3.10")).toBeLessThan(0);
    expect(compareWbsNo("2.1", "10")).toBeLessThan(0);
  });

  it("treats missing trailing segments as zero", () => {
    expect(compareWbsNo("1", "1")).toBe(0);
    expect(compareWbsNo("2", "2.0")).toBe(0);
    expect(compareWbsNo("1", "1.0")).toBe(0);
    expect(compareWbsNo("1", "1.2")).toBeLessThan(0);
    expect(compareWbsNo("2.5", "2.10")).toBeLessThan(0);
    expect(compareWbsNo("1.2.3", "1.2.3.4")).toBeLessThan(0);
    expect(compareWbsNo("9", "9.0.1")).toBeLessThan(0);
    expect(compareWbsNo("1.2", "1")).toBeGreaterThan(0);
    expect(compareWbsNo("1", "1.2")).toBeLessThan(0);
    expect(compareWbsNo("1.0.2", "1.0")).toBeGreaterThan(0);
    expect(compareWbsNo("1.0.1", "1.0")).toBe(1);
  });

  it("sorts wbs items", () => {
    const sorted = sortWbsItems([
      { no: "3.2", name: "b", assignee: "a" },
      { no: "3.1", name: "a", assignee: "a" },
      { no: "2", name: "c", assignee: "a" },
    ]);
    expect(sorted.map((i) => i.no)).toEqual(["2", "3.1", "3.2"]);
  });
});