export interface SqlExecutor {
  execute(sql: string, bind?: readonly unknown[]): Promise<number>;
  select<T extends Record<string, unknown>>(
    sql: string,
    bind?: readonly unknown[],
  ): Promise<T[]>;
}