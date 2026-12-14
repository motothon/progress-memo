import Database from "better-sqlite3";
import { beforeEach, describe, expect, it } from "vitest";
import type { Repository } from "@/app/repository";
import { DuplicateWbsError } from "@/domain/errors";
import type { DailyMemo } from "@/domain/types";
import { DuplicateMemoEntryError } from "@/domain/validateDailyMemo";
import { createBetterSqliteExecutor } from "@/infra/sql/betterSqliteExecutor";
import { SqliteRepository } from "@/infra/sqliteRepository";
import { WebRepository } from "@/infra/webRepository";

function makeSqliteRepo(db = new Database(":memory:")): { repo: Repository; db: Database.Database } {
  return { repo: new SqliteRepository(createBetterSqliteExecutor(db)), db };
}

const implementations: { name: string; create: () => Repository }[] = [
  { name: "SqliteRepository", create: () => makeSqliteRepo().repo },
  { name: "WebRepository", create: () => new WebRepository() },
];

const fullMemo: DailyMemo = {
  date: "2026-03-15",
  issues: "課題1\n課題2",
  notes: "メモ1行目\nメモ2行目",
  entries: [
    { wbsNo: "3.10", percent: 40, note: "entry A\nline2" },
    { wbsNo: "3.2", percent: 100, note: "done" },
    { wbsNo: "1", percent: 0, note: "" },
  ],
};

describe.each(implementations)("$name contract", ({ create }) => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("persists WBS across reload", async () => {
    const repo = create();
    await repo.addWbs({
      no: "3.2",
      name: "設計",
      assignee: "Alice",
      plannedStart: "2026-01-10",
      plannedEnd: "2026-01-20",
    });
    await repo.updateWbs({
      no: "3.2",
      name: "詳細設計",
      assignee: "Alice",
      plannedStart: "2026-01-11",
      plannedEnd: "2026-01-21",
    });
    const list = await repo.listWbs();
    expect(list).toHaveLength(1);
    expect(list[0]?.name).toBe("詳細設計");
    expect(list[0]?.plannedStart).toBe("2026-01-11");
    expect(list[0]?.plannedEnd).toBe("2026-01-21");
  });

  it("sorts WBS by numeric segments (3.2 before 3.10)", async () => {
    const repo = create();
    await repo.addWbs({ no: "3.10", name: "ten", assignee: "A" });
    await repo.addWbs({ no: "3.2", name: "two", assignee: "A" });
    expect((await repo.listWbs()).map((w) => w.no)).toEqual(["3.2", "3.10"]);
  });

  it("rejects updating unknown WBS", async () => {
    const repo = create();
    await expect(
      repo.updateWbs({ no: "9.9", name: "missing", assignee: "X" }),
    ).rejects.toThrow(/not found/);
  });

  it("round-trips planned dates on create", async () => {
    const repo = create();
    await repo.addWbs({
      no: "5",
      name: "dated",
      assignee: "P",
      plannedStart: "2026-02-01",
      plannedEnd: "2026-02-02",
    });
    const item = (await repo.listWbs()).find((w) => w.no === "5");
    expect(item?.plannedStart).toBe("2026-02-01");
    expect(item?.plannedEnd).toBe("2026-02-02");
  });

  it("stores WBS without optional planned dates", async () => {
    const repo = create();
    await repo.addWbs({ no: "4", name: "no dates", assignee: "N" });
    const item = (await repo.listWbs()).find((w) => w.no === "4");
    expect(item?.plannedStart).toBeUndefined();
    expect(item?.plannedEnd).toBeUndefined();
  });

  it("rejects duplicate WBS numbers", async () => {
    const repo = create();
    await repo.addWbs({ no: "1.1", name: "A", assignee: "X" });
    await expect(repo.addWbs({ no: "1.1", name: "B", assignee: "Y" })).rejects.toBeInstanceOf(
      DuplicateWbsError,
    );
  });

  it("updates the matching WBS when multiple exist", async () => {
    const repo = create();
    await repo.addWbs({ no: "1.1", name: "first", assignee: "A" });
    await repo.addWbs({ no: "1.2", name: "second", assignee: "B" });
    await repo.updateWbs({ no: "1.2", name: "second-updated", assignee: "B" });
    const items = await repo.listWbs();
    expect(items.find((w) => w.no === "1.1")?.name).toBe("first");
    expect(items.find((w) => w.no === "1.2")?.name).toBe("second-updated");
  });

  it("returns null for missing daily memo", async () => {
    const repo = create();
    expect(await repo.getDailyMemo("2099-01-01")).toBeNull();
  });

  it("round-trips DailyMemo with issues, notes, and sorted entries", async () => {
    const repo = create();
    await repo.saveDailyMemo(fullMemo);
    const loaded = await repo.getDailyMemo(fullMemo.date);
    expect(loaded).toEqual({
      ...fullMemo,
      entries: [
        { wbsNo: "1", percent: 0, note: "" },
        { wbsNo: "3.2", percent: 100, note: "done" },
        { wbsNo: "3.10", percent: 40, note: "entry A\nline2" },
      ],
    });
  });

  it("round-trips empty daily memo entries", async () => {
    const repo = create();
    const empty: DailyMemo = { date: "2026-04-01", entries: [], issues: "", notes: "" };
    await repo.saveDailyMemo(empty);
    expect(await repo.getDailyMemo(empty.date)).toEqual(empty);
  });

  it("lists daily memos sorted by date", async () => {
    const repo = create();
    await repo.saveDailyMemo({ date: "2026-02-01", entries: [], issues: "", notes: "b" });
    await repo.saveDailyMemo({ date: "2026-01-15", entries: [], issues: "", notes: "a" });
    expect((await repo.listDailyMemos()).map((m) => m.date)).toEqual(["2026-01-15", "2026-02-01"]);
  });

  it("rejects duplicate wbsNo in memo entries", async () => {
    const repo = create();
    await expect(
      repo.saveDailyMemo({
        date: "2026-05-01",
        entries: [
          { wbsNo: "1.1", percent: 10, note: "a" },
          { wbsNo: "1.1", percent: 20, note: "b" },
        ],
        issues: "",
        notes: "",
      }),
    ).rejects.toBeInstanceOf(DuplicateMemoEntryError);
  });

  it("does not delete existing memo when validation fails on overwrite", async () => {
    const repo = create();
    const saved: DailyMemo = {
      date: "2026-05-03",
      entries: [{ wbsNo: "2.1", percent: 30, note: "keep" }],
      issues: "x",
      notes: "y",
    };
    await repo.saveDailyMemo(saved);
    await expect(
      repo.saveDailyMemo({
        ...saved,
        entries: [
          { wbsNo: "2.1", percent: 40, note: "a" },
          { wbsNo: "2.1", percent: 50, note: "b" },
        ],
      }),
    ).rejects.toBeInstanceOf(DuplicateMemoEntryError);
    expect(await repo.getDailyMemo(saved.date)).toEqual({
      ...saved,
      entries: [{ wbsNo: "2.1", percent: 30, note: "keep" }],
    });
  });

  it("rejects invalid memo percent", async () => {
    const repo = create();
    await expect(
      repo.saveDailyMemo({
        date: "2026-05-02",
        entries: [{ wbsNo: "1.1", percent: 101, note: "" }],
        issues: "",
        notes: "",
      }),
    ).rejects.toThrow(RangeError);
  });

  it("overwrites daily memo for the same date", async () => {
    const repo = create();
    await repo.saveDailyMemo({
      date: "2026-01-01",
      entries: [{ wbsNo: "1.1", percent: 10, note: "a" }],
      issues: "",
      notes: "first",
    });
    await repo.saveDailyMemo({
      date: "2026-01-01",
      entries: [{ wbsNo: "1.1", percent: 50, note: "b" }],
      issues: "blocked",
      notes: "second",
    });
    const memo = await repo.getDailyMemo("2026-01-01");
    expect(memo?.notes).toBe("second");
    expect(memo?.entries[0]?.percent).toBe(50);
    expect((await repo.listDailyMemos()).filter((m) => m.date === "2026-01-01")).toHaveLength(1);
  });
});

describe("SqliteRepository persistence", () => {
  it("reloads data from a new repository on the same database", async () => {
    const { repo: first, db } = makeSqliteRepo();
    await first.addWbs({ no: "1.2", name: "persist", assignee: "Bob" });
    const second = new SqliteRepository(createBetterSqliteExecutor(db));
    expect(await second.listWbs()).toEqual([{ no: "1.2", name: "persist", assignee: "Bob" }]);
  });
});

describe("WebRepository persistence", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("reloads data from localStorage in a new instance", async () => {
    const first = new WebRepository();
    await first.addWbs({ no: "1.2", name: "persist", assignee: "Bob" });
    const second = new WebRepository();
    expect(await second.listWbs()).toEqual([{ no: "1.2", name: "persist", assignee: "Bob" }]);
  });
});