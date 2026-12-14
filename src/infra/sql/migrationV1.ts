import type { SqlExecutor } from "@/infra/sql/types";

const MIGRATION_V1_SQL = [
  `CREATE TABLE IF NOT EXISTS schema_version (
    version INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS wbs_items (
    no TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    assignee TEXT NOT NULL,
    planned_start TEXT,
    planned_end TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS daily_memos (
    date TEXT PRIMARY KEY,
    issues TEXT NOT NULL,
    notes TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS memo_entries (
    date TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    wbs_no TEXT NOT NULL,
    percent INTEGER NOT NULL,
    note TEXT NOT NULL,
    PRIMARY KEY (date, sort_order),
    UNIQUE (date, wbs_no),
    FOREIGN KEY (date) REFERENCES daily_memos(date) ON DELETE CASCADE
  )`,
];

export async function migrateToV1(executor: SqlExecutor): Promise<void> {
  await executor.execute(MIGRATION_V1_SQL[0]!);
  const versions = await executor.select<{ version: number }>(
    "SELECT version FROM schema_version LIMIT 1",
  );
  if (versions.length > 0) {
    return;
  }
  for (const sql of MIGRATION_V1_SQL.slice(1)) {
    await executor.execute(sql);
  }
  await executor.execute("INSERT INTO schema_version (version) VALUES (?)", [1]);
}