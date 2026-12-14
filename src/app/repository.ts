import type { DailyMemo, WbsItem } from "@/domain/types";

export interface Repository {
  listWbs(): Promise<WbsItem[]>;
  addWbs(item: WbsItem): Promise<void>;
  updateWbs(item: WbsItem): Promise<void>;
  getDailyMemo(date: string): Promise<DailyMemo | null>;
  saveDailyMemo(memo: DailyMemo): Promise<void>;
  listDailyMemos(): Promise<DailyMemo[]>;
}