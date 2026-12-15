import { describe, expect, it } from "vitest";
import type { DailyMemo, WbsItem } from "@/domain/types";
import {
  actualEnd,
  actualStart,
  currentPercent,
  overallPercent,
  previousOverallPercent,
  previousPercent,
  summarizeOverallProgress,
  updatedOn,
} from "@/domain/wbsProgress";

const items: WbsItem[] = [
  { no: "1", name: "a", assignee: "A" },
  { no: "2", name: "b", assignee: "B" },
];

function memo(date: string, entries: { wbsNo: string; percent: number }[]): DailyMemo {
  return {
    date,
    issues: "",
    notes: "",
    entries: entries.map((e) => ({ ...e, note: "" })),
  };
}

describe("wbsProgress", () => {
  const memos = [
    memo("2026-01-01", [{ wbsNo: "1", percent: 0 }]),
    memo("2026-01-02", [{ wbsNo: "1", percent: 1 }]),
    memo("2026-01-03", [{ wbsNo: "1", percent: 99 }]),
    memo("2026-01-04", [{ wbsNo: "1", percent: 100 }]),
    memo("2026-01-05", [{ wbsNo: "2", percent: 50 }]),
  ];

  it("currentPercent uses latest memo on or before date", () => {
    expect(currentPercent("1", memos, "2026-01-01")).toBe(0);
    expect(currentPercent("1", memos, "2026-01-02")).toBe(1);
    expect(currentPercent("1", memos, "2026-01-03")).toBe(99);
    expect(currentPercent("1", memos, "2026-01-10")).toBe(100);
    expect(currentPercent("9", memos, "2026-01-10")).toBe(0);
  });

  it("previousPercent uses latest memo strictly before date", () => {
    expect(previousPercent("1", memos, "2026-01-02")).toBe(0);
    expect(previousPercent("1", memos, "2026-01-03")).toBe(1);
    expect(previousPercent("1", memos, "2026-01-01")).toBe(0);
    const single = [memo("2026-02-01", [{ wbsNo: "1", percent: 7 }])];
    expect(previousPercent("1", single, "2026-02-02")).toBe(7);
  });

  it("actualStart and actualEnd pick first threshold days", () => {
    expect(actualStart("1", memos)).toBe("2026-01-02");
    expect(actualEnd("1", memos)).toBe("2026-01-04");
    expect(actualStart("2", memos)).toBe("2026-01-05");
    expect(actualEnd("2", memos)).toBe("");
    const skipMemos = [
      memo("2026-01-01", [{ wbsNo: "9", percent: 10 }]),
      memo("2026-01-02", [{ wbsNo: "1", percent: 100 }]),
    ];
    expect(actualEnd("1", skipMemos)).toBe("2026-01-02");
    expect(actualEnd("9", skipMemos)).toBe("");
  });

  it("updatedOn is true only when entry exists on that date", () => {
    expect(updatedOn("1", memos, "2026-01-03")).toBe(true);
    expect(updatedOn("2", memos, "2026-01-03")).toBe(false);
    expect(updatedOn("1", memos, "2026-01-09")).toBe(false);
  });

  it("overallPercent rounds and empty items yield null", () => {
    const roundMemos = [
      memo("2026-01-01", [
        { wbsNo: "1", percent: 33 },
        { wbsNo: "2", percent: 34 },
      ]),
    ];
    expect(overallPercent(items, roundMemos, "2026-01-01")).toBe(34);
    const halfMemos = [
      memo("2026-01-01", [
        { wbsNo: "1", percent: 49 },
        { wbsNo: "2", percent: 50 },
      ]),
    ];
    expect(overallPercent(items, halfMemos, "2026-01-01")).toBe(50);
    expect(overallPercent([], memos, "2026-01-01")).toBeNull();
  });

  it("previousOverallPercent uses latest memo date before today", () => {
    const progressMemos = [
      memo("2026-01-01", [
        { wbsNo: "1", percent: 10 },
        { wbsNo: "2", percent: 10 },
      ]),
      memo("2026-01-02", [{ wbsNo: "1", percent: 20 }]),
    ];
    expect(previousOverallPercent(items, progressMemos, "2026-01-03")).toBe(15);
    expect(previousOverallPercent(items, [], "2026-01-01")).toBeNull();
    expect(previousOverallPercent(items, progressMemos, "2026-01-01")).toBeNull();
  });

  it("summarizeOverallProgress formats delta branches", () => {
    const up = summarizeOverallProgress(
      items,
      [
        memo("2026-01-01", [
          { wbsNo: "1", percent: 0 },
          { wbsNo: "2", percent: 0 },
        ]),
        memo("2026-01-02", [
          { wbsNo: "1", percent: 0 },
          { wbsNo: "2", percent: 0 },
        ]),
        memo("2026-01-03", [
          { wbsNo: "1", percent: 50 },
          { wbsNo: "2", percent: 50 },
        ]),
      ],
      "2026-01-03",
    );
    expect(up.current).toBe(50);
    expect(up.previous).toBe(0);
    expect(up.deltaLabel).toBe("+50");

    const flat = summarizeOverallProgress(
      items,
      [memo("2026-04-01", [{ wbsNo: "1", percent: 40 }])],
      "2026-04-01",
    );
    expect(flat.previous).toBeNull();
    expect(flat.deltaLabel).toBeNull();

    const zeroItems = summarizeOverallProgress([], memos, "2026-01-01");
    expect(zeroItems.current).toBeNull();

    const down = summarizeOverallProgress(
      items,
      [
        memo("2026-03-02", [
          { wbsNo: "1", percent: 80 },
          { wbsNo: "2", percent: 80 },
        ]),
        memo("2026-03-03", [
          { wbsNo: "1", percent: 20 },
          { wbsNo: "2", percent: 20 },
        ]),
      ],
      "2026-03-03",
    );
    expect(down.deltaLabel).toBe("-60");

    const same = summarizeOverallProgress(
      items,
      [
        memo("2026-03-01", [
          { wbsNo: "1", percent: 40 },
          { wbsNo: "2", percent: 40 },
        ]),
        memo("2026-03-02", [
          { wbsNo: "1", percent: 40 },
          { wbsNo: "2", percent: 40 },
        ]),
      ],
      "2026-03-03",
    );
    expect(same.deltaLabel).toBe("±0");
  });
});