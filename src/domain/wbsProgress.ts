import type { DailyMemo, WbsItem } from "@/domain/types";

function sortedMemos(memos: DailyMemo[]): DailyMemo[] {
  return [...memos].sort((a, b) => a.date.localeCompare(b.date));
}

function memosOnOrBefore(memos: DailyMemo[], date: string): DailyMemo[] {
  return sortedMemos(memos.filter((m) => m.date <= date));
}

function memosBefore(memos: DailyMemo[], date: string): DailyMemo[] {
  return sortedMemos(memos.filter((m) => m.date < date));
}

function percentInMemo(memo: DailyMemo, wbsNo: string): number | null {
  const entry = memo.entries.find((e) => e.wbsNo === wbsNo);
  return entry === undefined ? null : entry.percent;
}

export function currentPercent(wbsNo: string, memos: DailyMemo[], date: string): number {
  const relevant = memosOnOrBefore(memos, date);
  for (let i = relevant.length - 1; i >= 0; i -= 1) {
    const value = percentInMemo(relevant[i]!, wbsNo);
    if (value !== null) {
      return value;
    }
  }
  return 0;
}

export function previousPercent(wbsNo: string, memos: DailyMemo[], date: string): number {
  const relevant = memosBefore(memos, date);
  for (let i = relevant.length - 1; i >= 0; i -= 1) {
    const value = percentInMemo(relevant[i]!, wbsNo);
    if (value !== null) {
      return value;
    }
  }
  return 0;
}

export function overallPercent(items: WbsItem[], memos: DailyMemo[], date: string): number | null {
  if (items.length === 0) {
    return null;
  }
  let sum = 0;
  for (const item of items) {
    sum += currentPercent(item.no, memos, date);
  }
  return Math.round(sum / items.length);
}

export function previousOverallPercent(
  items: WbsItem[],
  memos: DailyMemo[],
  date: string,
): number | null {
  const before = memosBefore(memos, date);
  if (before.length === 0) {
    return null;
  }
  const latestDate = before[before.length - 1]!.date;
  return overallPercent(items, memos, latestDate);
}

export function actualStart(wbsNo: string, memos: DailyMemo[]): string {
  for (const memo of sortedMemos(memos)) {
    const value = percentInMemo(memo, wbsNo);
    if (value !== null && value >= 1) {
      return memo.date;
    }
  }
  return "";
}

export function actualEnd(wbsNo: string, memos: DailyMemo[]): string {
  for (const memo of sortedMemos(memos)) {
    const value = percentInMemo(memo, wbsNo);
    if (value !== null && value === 100) {
      return memo.date;
    }
  }
  return "";
}

export function updatedOn(wbsNo: string, memos: DailyMemo[], date: string): boolean {
  const memo = memos.find((m) => m.date === date);
  if (!memo) {
    return false;
  }
  return memo.entries.some((e) => e.wbsNo === wbsNo);
}

export type OverallProgressSummary = {
  current: number | null;
  previous: number | null;
  deltaLabel: string | null;
};

export function summarizeOverallProgress(
  items: WbsItem[],
  memos: DailyMemo[],
  date: string,
): OverallProgressSummary {
  const current = overallPercent(items, memos, date);
  const previous = previousOverallPercent(items, memos, date);
  if (current === null) {
    return { current: null, previous: null, deltaLabel: null };
  }
  if (previous === null) {
    return { current, previous: null, deltaLabel: null };
  }
  const delta = current - previous;
  let deltaLabel: string;
  if (delta > 0) {
    deltaLabel = `+${delta}`;
  } else if (delta < 0) {
    deltaLabel = String(delta);
  } else {
    deltaLabel = "±0";
  }
  return { current, previous, deltaLabel };
}