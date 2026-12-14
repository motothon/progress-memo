import type { Repository } from "@/app/repository";
import type { WbsItem } from "@/domain/types";

export async function registerWbsPasteRows(
  repository: Repository,
  rows: readonly WbsItem[],
): Promise<void> {
  if (rows.length < 1) {
    throw new Error("貼り付け登録する行がありません");
  }
  for (const item of rows) {
    await repository.addWbs(item);
  }
}