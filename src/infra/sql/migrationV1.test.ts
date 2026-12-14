import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";
import { createBetterSqliteExecutor } from "@/infra/sql/betterSqliteExecutor";
import { migrateToV1 } from "@/infra/sql/migrationV1";

describe("migrateToV1", () => {
  it("applies schema only once", async () => {
    const db = new Database(":memory:");
    const executor = createBetterSqliteExecutor(db);
    await migrateToV1(executor);
    await migrateToV1(executor);
    const versions = await executor.select<{ version: number }>(
      "SELECT version FROM schema_version",
    );
    expect(versions).toEqual([{ version: 1 }]);
  });
});