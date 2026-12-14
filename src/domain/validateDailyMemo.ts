import { deriveStatus } from "@/domain/deriveStatus";
import type { DailyMemo } from "@/domain/types";

export class DuplicateMemoEntryError extends Error {
  constructor(public readonly wbsNo: string) {
    super(`Duplicate memo entry for WBS: ${wbsNo}`);
    this.name = "DuplicateMemoEntryError";
  }
}

export function validateDailyMemo(memo: DailyMemo): void {
  const seen = new Set<string>();
  for (const entry of memo.entries) {
    if (seen.has(entry.wbsNo)) {
      throw new DuplicateMemoEntryError(entry.wbsNo);
    }
    seen.add(entry.wbsNo);
    deriveStatus(entry.percent);
  }
}