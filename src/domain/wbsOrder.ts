import type { WbsItem } from "@/domain/types";

export function compareWbsNo(a: string, b: string): number {
  const pa = a.split(".").map((part) => Number(part));
  const pb = b.split(".").map((part) => Number(part));
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va !== vb) {
      return va - vb;
    }
  }
  return 0;
}

export function sortWbsItems(items: WbsItem[]): WbsItem[] {
  return [...items].sort((x, y) => compareWbsNo(x.no, y.no));
}