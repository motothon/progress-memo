import Database from "better-sqlite3";
import { beforeEach, describe, expect, it } from "vitest";
import type { Repository } from "@/app/repository";
import { DuplicateWbsError } from "@/domain/errors";
import { createBetterSqliteExecutor } from "@/infra/sql/betterSqliteExecutor";
import { SqliteRepository } from "@/infra/sqliteRepository";
import { WebRepository } from "@/infra/webRepository";

function makeSqliteRepo(): Repository {
  const db = new Database(":memory:");
  return new SqliteRepository(createBetterSqliteExecutor(db));
}

const implementations: { name: string; create: () => Repository }[] = [
  { name: "SqliteRepository", create: makeSqliteRepo },
  { name: "WebRepository", create: () => new WebRepository() },
];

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
    });
    await repo.updateWbs({
      no: "3.2",
      name: "詳細設計",
      assignee: "Alice",
    });
    const list = await repo.listWbs();
    expect(list).toHaveLength(1);
    expect(list[0]?.name).toBe("詳細設計");
  });

  it("rejects duplicate WBS numbers", async () => {
    const repo = create();
    await repo.addWbs({ no: "1.1", name: "A", assignee: "X" });
    await expect(repo.addWbs({ no: "1.1", name: "B", assignee: "Y" })).rejects.toBeInstanceOf(
      DuplicateWbsError,
    );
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