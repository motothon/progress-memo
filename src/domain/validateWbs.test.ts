import { describe, expect, it } from "vitest";
import {
  isValidCalendarParts,
  optionalPlannedField,
  isValidWbsNoFormat,
  normalizePlannedDate,
  validateNewWbs,
  validateWbsFields,
} from "@/domain/validateWbs";

describe("validateWbs", () => {
  it("optionalPlannedField treats blank strings as undefined", () => {
    expect(optionalPlannedField(undefined)).toBeUndefined();
    expect(optionalPlannedField("")).toBeUndefined();
    expect(optionalPlannedField("   ")).toBeUndefined();
    expect(optionalPlannedField("2026-01-01")).toBe("2026-01-01");
  });

  it("isValidCalendarParts rejects invalid y/m/d combinations", () => {
    expect(isValidCalendarParts(2024, 2, 29)).toBe(true);
    expect(isValidCalendarParts(2026, 2, 30)).toBe(false);
    expect(isValidCalendarParts(2026, 13, 1)).toBe(false);
    expect(isValidCalendarParts(2026, 1, 32)).toBe(false);
  });
  it("accepts dotted numeric WBS numbers", () => {
    expect(isValidWbsNoFormat("3.2")).toBe(true);
    expect(isValidWbsNoFormat("1.10")).toBe(true);
    expect(isValidWbsNoFormat("3.2.1")).toBe(true);
    expect(isValidWbsNoFormat("3.")).toBe(false);
    expect(isValidWbsNoFormat("a.1")).toBe(false);
  });

  it("normalizes slash dates and rejects invalid values", () => {
    expect(normalizePlannedDate("2026/3/9")).toBe("2026-03-09");
    expect(normalizePlannedDate("2026-13-01")).toBeNull();
    expect(normalizePlannedDate("2026-01-32")).toBeNull();
    expect(normalizePlannedDate("")).toBeUndefined();
    expect(normalizePlannedDate("not-a-date")).toBeNull();
    expect(normalizePlannedDate("2026-02-30")).toBeNull();
    expect(normalizePlannedDate("2026/2/30")).toBeNull();
    expect(normalizePlannedDate("2024-02-29")).toBe("2024-02-29");
  });

  it("validates planned date order including same-day", () => {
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

  it("requires name but allows empty assignee", () => {
    expect(validateWbsFields({ no: "1", name: "", assignee: "a" }).ok).toBe(false);
    const emptyAssignee = validateWbsFields({ no: "1", name: "n", assignee: "" });
    expect(emptyAssignee.ok).toBe(true);
    if (emptyAssignee.ok) {
      expect(emptyAssignee.item.assignee).toBe("");
    }
  });

  it("sets both planned dates when both are provided", () => {
    const both = validateWbsFields({
      no: "1",
      name: "n",
      assignee: "a",
      plannedStart: "2026-01-01",
      plannedEnd: "2026-01-02",
    });
    expect(both.ok).toBe(true);
    if (both.ok) {
      expect(both.item.plannedStart).toBe("2026-01-01");
      expect(both.item.plannedEnd).toBe("2026-01-02");
    }
  });

  it("treats whitespace-only planned dates as omitted", () => {
    const blank = validateWbsFields({
      no: "1",
      name: "n",
      assignee: "a",
      plannedStart: "   ",
      plannedEnd: "  \t ",
    });
    expect(blank.ok).toBe(true);
    if (blank.ok) {
      expect(blank.item).not.toHaveProperty("plannedStart");
      expect(blank.item).not.toHaveProperty("plannedEnd");
    }
  });

  it("allows omitted or empty planned dates", () => {
    const startOnly = validateWbsFields({
      no: "1",
      name: "n",
      assignee: "a",
      plannedStart: "2026-01-05",
      plannedEnd: "",
    });
    expect(startOnly.ok).toBe(true);
    if (startOnly.ok) {
      expect(startOnly.item.plannedEnd).toBeUndefined();
    }
    const endOnly = validateWbsFields({
      no: "2",
      name: "n",
      assignee: "a",
      plannedStart: "",
      plannedEnd: "2026-01-05",
    });
    expect(endOnly.ok).toBe(true);
  });

  it("rejects invalid planned start or end", () => {
    expect(
      validateWbsFields({
        no: "1",
        name: "n",
        assignee: "a",
        plannedStart: "oops",
      }).ok,
    ).toBe(false);
    expect(
      validateWbsFields({
        no: "1",
        name: "n",
        assignee: "a",
        plannedEnd: "oops",
      }).ok,
    ).toBe(false);
  });

  it("omits planned date keys when not provided", () => {
    const bare = validateWbsFields({ no: "1", name: "n", assignee: "a" });
    expect(bare.ok).toBe(true);
    if (bare.ok) {
      expect(bare.item).not.toHaveProperty("plannedStart");
      expect(bare.item).not.toHaveProperty("plannedEnd");
    }
  });

  it("rejects duplicate on create", () => {
    const result = validateNewWbs({ no: "1", name: "n", assignee: "a" }, ["1"]);
    expect(result.ok).toBe(false);
  });
});