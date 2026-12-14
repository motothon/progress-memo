import type Database from "better-sqlite3";
import type { SqlExecutor } from "@/infra/sql/types";

export function createBetterSqliteExecutor(database: Database.Database): SqlExecutor {
  return {
    async execute(sql, bind = []) {
      const result = database.prepare(sql).run(...bind);
      return result.changes;
    },
    async select<T extends Record<string, unknown>>(
      sql: string,
      bind: readonly unknown[] = [],
    ): Promise<T[]> {
      return database.prepare(sql).all(...bind) as T[];
    },
  };
}