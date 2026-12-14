import { compareWbsNo } from "@/domain/wbsOrder";
import type { MemoEntry } from "@/domain/types";

export function sortMemoEntries(entries: MemoEntry[]): MemoEntry[] {
  return [...entries].sort((a, b) => compareWbsNo(a.wbsNo, b.wbsNo));
}