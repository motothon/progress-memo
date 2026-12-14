import { describe, expect, it } from "vitest";
import { isValidWbsNoFormat, validateNewWbs, validateWbsFields } from "@/domain/validateWbs";

describe("validateWbs", () => {
  it("accepts dotted numeric WBS numbers", () => {
    expect(isValidWbsNoFormat("3.2")).toBe(true);
    expect(isValidWbsNoFormat("1.10")).toBe(true);
    expect(isValidWbsNoFormat("3.2.1")).toBe(true);
    expect(isValidWbsNoFormat("3.")).toBe(false);
    expect(isValidWbsNoFormat("a.1")).toBe(false);
  });

  it("validates planned date order", () => {
    const ok = validateWbsFields({
      no: "1",
      name: "n",
      assignee: "a",
      plannedStart: "2026-01-01",
      plannedEnd: "2026-01-01",
    });
    expect(ok.ok).toBe(true);
    const bad = validateWbsFields({
      no: "1",
      name: "n",
      assignee: "a",
      plannedStart: "2026-01-02",
      plannedEnd: "2026-01-01",
    });
    expect(bad.ok).toBe(false);
  });

  it("rejects duplicate on create", () => {
    const result = validateNewWbs({ no: "1", name: "n", assignee: "a" }, ["1"]);
    expect(result.ok).toBe(false);
  });
});