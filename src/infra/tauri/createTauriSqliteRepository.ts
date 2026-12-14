import TauriDatabase from "@tauri-apps/plugin-sql";
import type { Repository } from "@/app/repository";
import type { SqlExecutor } from "@/infra/sql/types";
import { SqliteRepository } from "@/infra/sqliteRepository";

function createTauriSqlExecutor(db: Awaited<ReturnType<typeof TauriDatabase.load>>): SqlExecutor {
  return {
    async execute(sql, bind = []) {
      const result = await db.execute(sql, [...bind]);
      return result.rowsAffected ?? 0;
    },
    async select(sql, bind = []) {
      return db.select(sql, [...bind]);
    },
  };
}

export async function createTauriSqliteRepository(): Promise<Repository> {
  const db = await TauriDatabase.load("sqlite:progress_memo.db");
  return new SqliteRepository(createTauriSqlExecutor(db));
}