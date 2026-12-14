import type { Repository } from "@/app/repository";
import { DuplicateWbsError } from "@/domain/errors";
import { sortWbsItems } from "@/domain/wbsOrder";
import { validateDailyMemo } from "@/domain/validateDailyMemo";
import type { DailyMemo, MemoEntry, WbsItem } from "@/domain/types";
import { migrateToV1 } from "@/infra/sql/migrationV1";
import type { SqlExecutor } from "@/infra/sql/types";

function rowToWbs(row: Record<string, unknown>): WbsItem {
  const item: WbsItem = {
    no: String(row.no),
    name: String(row.name),
    assignee: String(row.assignee),
  };
  if (row.planned_start != null) {
    item.plannedStart = String(row.planned_start);
  }
  if (row.planned_end != null) {
    item.plannedEnd = String(row.planned_end);
  }
  return item;
}

export class SqliteRepository implements Repository {
  private ready: Promise<void>;

  constructor(private readonly sql: SqlExecutor) {
    this.ready = migrateToV1(sql);
  }

  private async ensureReady(): Promise<void> {
    await this.ready;
  }

  async listWbs(): Promise<WbsItem[]> {
    await this.ensureReady();
    const rows = await this.sql.select<Record<string, unknown>>(
      "SELECT no, name, assignee, planned_start, planned_end FROM wbs_items",
    );
    return sortWbsItems(rows.map(rowToWbs));
  }

  async addWbs(item: WbsItem): Promise<void> {
    await this.ensureReady();
    const existing = await this.sql.select<{ no: string }>(
      "SELECT no FROM wbs_items WHERE no = ?",
      [item.no],
    );
    if (existing.length > 0) {
      throw new DuplicateWbsError(item.no);
    }
    await this.sql.execute(
      `INSERT INTO wbs_items (no, name, assignee, planned_start, planned_end)
       VALUES (?, ?, ?, ?, ?)`,
      [item.no, item.name, item.assignee, item.plannedStart ?? null, item.plannedEnd ?? null],
    );
  }

  async updateWbs(item: WbsItem): Promise<void> {
    await this.ensureReady();
    const changes = await this.sql.execute(
      `UPDATE wbs_items SET name = ?, assignee = ?, planned_start = ?, planned_end = ?
       WHERE no = ?`,
      [item.name, item.assignee, item.plannedStart ?? null, item.plannedEnd ?? null, item.no],
    );
    if (changes === 0) {
      throw new Error(`WBS not found: ${item.no}`);
    }
  }

  async getDailyMemo(date: string): Promise<DailyMemo | null> {
    await this.ensureReady();
    const memos = await this.sql.select<Record<string, unknown>>(
      "SELECT date, issues, notes FROM daily_memos WHERE date = ?",
      [date],
    );
    if (memos.length === 0) {
      return null;
    }
    const memo = memos[0]!;
    const entries = await this.loadEntries(date);
    return {
      date: String(memo.date),
      issues: String(memo.issues),
      notes: String(memo.notes),
      entries,
    };
  }

  async saveDailyMemo(memo: DailyMemo): Promise<void> {
    await this.ensureReady();
    validateDailyMemo(memo);
    await this.sql.execute("DELETE FROM memo_entries WHERE date = ?", [memo.date]);
    await this.sql.execute("DELETE FROM daily_memos WHERE date = ?", [memo.date]);
    await this.sql.execute(
      "INSERT INTO daily_memos (date, issues, notes) VALUES (?, ?, ?)",
      [memo.date, memo.issues, memo.notes],
    );
    for (let index = 0; index < memo.entries.length; index += 1) {
      const entry = memo.entries[index]!;
      await this.sql.execute(
        `INSERT INTO memo_entries (date, sort_order, wbs_no, percent, note)
         VALUES (?, ?, ?, ?, ?)`,
        [memo.date, index, entry.wbsNo, entry.percent, entry.note],
      );
    }
  }

  async listDailyMemos(): Promise<DailyMemo[]> {
    await this.ensureReady();
    const rows = await this.sql.select<{ date: string }>(
      "SELECT date FROM daily_memos ORDER BY date",
    );
    const memos: DailyMemo[] = [];
    for (const row of rows) {
      const memo = await this.getDailyMemo(row.date);
      if (memo) {
        memos.push(memo);
      }
    }
    return memos;
  }

  private async loadEntries(date: string): Promise<MemoEntry[]> {
    const rows = await this.sql.select<Record<string, unknown>>(
      "SELECT wbs_no, percent, note FROM memo_entries WHERE date = ? ORDER BY sort_order",
      [date],
    );
    return rows.map((row) => ({
      wbsNo: String(row.wbs_no),
      percent: Number(row.percent),
      note: String(row.note),
    }));
  }
}