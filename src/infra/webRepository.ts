import type { Repository } from "@/app/repository";
import { DuplicateWbsError } from "@/domain/errors";
import { sortMemoEntries } from "@/domain/sortMemoEntries";
import { sortWbsItems } from "@/domain/wbsOrder";
import { validateDailyMemo } from "@/domain/validateDailyMemo";
import type { DailyMemo, WbsItem } from "@/domain/types";

const STORAGE_KEY = "progress-memo:v1";

type StoragePayload = {
  wbs: WbsItem[];
  memos: Record<string, DailyMemo>;
};

function emptyPayload(): StoragePayload {
  return { wbs: [], memos: {} };
}

export class WebRepository implements Repository {
  private payload: StoragePayload;

  constructor() {
    this.payload = WebRepository.loadFromStorage();
  }

  private static loadFromStorage(): StoragePayload {
    if (typeof localStorage === "undefined") {
      return emptyPayload();
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return emptyPayload();
    }
    try {
      return JSON.parse(raw) as StoragePayload;
    } catch {
      return emptyPayload();
    }
  }

  private persist(): void {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.payload));
    }
  }

  async listWbs(): Promise<WbsItem[]> {
    return sortWbsItems(this.payload.wbs);
  }

  async addWbs(item: WbsItem): Promise<void> {
    if (this.payload.wbs.some((w) => w.no === item.no)) {
      throw new DuplicateWbsError(item.no);
    }
    this.payload.wbs.push({ ...item });
    this.persist();
  }

  async updateWbs(item: WbsItem): Promise<void> {
    const index = this.payload.wbs.findIndex((w) => w.no === item.no);
    if (index < 0) {
      throw new Error(`WBS not found: ${item.no}`);
    }
    this.payload.wbs[index] = { ...item };
    this.persist();
  }

  async getDailyMemo(date: string): Promise<DailyMemo | null> {
    const memo = this.payload.memos[date];
    if (!memo) {
      return null;
    }
    const copy = structuredClone(memo);
    copy.entries = sortMemoEntries(copy.entries);
    return copy;
  }

  async saveDailyMemo(memo: DailyMemo): Promise<void> {
    validateDailyMemo(memo);
    this.payload.memos[memo.date] = structuredClone(memo);
    this.persist();
  }

  async listDailyMemos(): Promise<DailyMemo[]> {
    return Object.values(this.payload.memos)
      .map((m) => structuredClone(m))
      .sort((a, b) => a.date.localeCompare(b.date));
  }
}