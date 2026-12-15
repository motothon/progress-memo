import { describe, expect, it } from "vitest";
import { parseWbsPaste } from "@/domain/parseWbsPaste";

describe("parseWbsPaste", () => {
  it("skips header row and normalizes slash dates", () => {
    const text = [
      "番号\t作業\t担当\t予定開始\t予定終了",
      "1.2\ttask\tAlice\t2026/1/5\t2026/01/10",
      "",
      "2\tother\tBob\t\t",
    ].join("\n");
    const result = parseWbsPaste(text, []);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.items).toHaveLength(2);
      expect(result.items[0]?.plannedStart).toBe("2026-01-05");
      expect(result.items[1]?.plannedStart).toBeUndefined();
    }
  });

  it("collects all row errors and registers nothing", () => {
    const text = ["bad\tonly\tthree", "x\ta\tb\tc\td"].join("\n");
    const result = parseWbsPaste(text, []);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.length).toBeGreaterThanOrEqual(2);
      expect(result.errors[0]?.row).toBe(1);
      expect(result.errors.some((e) => e.reason.includes("列が不足"))).toBe(true);
    }
  });

  it("rejects duplicate numbers within paste and against existing", () => {
    const dup = "1\ta\tA\t\t\n1\tb\tB\t\t";
    const r1 = parseWbsPaste(dup, []);
    expect(r1.ok).toBe(false);
    const r2 = parseWbsPaste("2\tx\tX\t\t", ["2"]);
    expect(r2.ok).toBe(false);
  });

  it("treats 番号 header only on the first row", () => {
    const text = "1.1\ttask\tA\t\t\n番号\tx\ty\t\t";
    const result = parseWbsPaste(text, []);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.row === 2)).toBe(true);
    }
  });

  it("rejects invalid WBS number format", () => {
    const result = parseWbsPaste("x.1\tt\tA\t\t", []);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0]?.reason).toBe("番号の書式が不正（貼り付け）");
    }
  });

  it("rejects impossible calendar dates in pasted columns", () => {
    const result = parseWbsPaste("1\tt\tA\t2026-02-30\t", []);
    expect(result.ok).toBe(false);
  });

  it("allows empty assignee in a row", () => {
    const result = parseWbsPaste("3\ttask\t\t\t\n", []);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.items[0]?.assignee).toBe("");
    }
  });

  it("rejects empty task name", () => {
    const result = parseWbsPaste("1\t\tA\t\t\n", []);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0]?.reason).toBe("作業名を入力してください");
    }
  });

  it("accepts empty paste as zero items", () => {
    const result = parseWbsPaste("\n\n", []);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.items).toHaveLength(0);
    }
  });

  it("rejects start after end", () => {
    const text = "3\tt\tT\t2026-02-02\t2026-02-01";
    const result = parseWbsPaste(text, []);
    expect(result.ok).toBe(false);
  });
});