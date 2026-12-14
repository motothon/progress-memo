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

describe.each(implementations)("$name contract", ({ name, create }) => {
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

  it("reloads persisted state in a new instance (Web)", async () => {
    if (name !== "WebRepository") {
      return;
    }
    const first = create();
    await first.addWbs({ no: "1.2", name: "persist", assignee: "Bob" });
    const second = create();
    const list = await second.listWbs();
    expect(list).toHaveLength(1);
    expect(list[0]?.name).toBe("persist");
  });

  it("returns null for missing daily memo", async () => {
    const repo = create();
    expect(await repo.getDailyMemo("2099-01-01")).toBeNull();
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