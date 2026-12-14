import { describe, expect, it } from "vitest";
import { compareWbsNo, sortWbsItems } from "@/domain/wbsOrder";

describe("compareWbsNo", () => {
  it("orders numeric segments", () => {
    expect(compareWbsNo("3.2", "3.10")).toBeLessThan(0);
    expect(compareWbsNo("2.1", "10")).toBeLessThan(0);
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