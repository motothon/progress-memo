import type { WbsItem } from "@/domain/types";

function firstNonZeroSegment(segments: number[], start: number): number | null {
  for (let i = start; i < segments.length; i += 1) {
    const value = segments[i]!;
    if (value !== 0) {
      return value;
    }
  }
  return null;
}

export function compareWbsNo(a: string, b: string): number {
  const pa = a.split(".").map((part) => Number(part));
  const pb = b.split(".").map((part) => Number(part));
  const shared = Math.min(pa.length, pb.length);
  for (let i = 0; i < shared; i += 1) {
    if (pa[i] !== pb[i]) {
      return pa[i]! - pb[i]!;
    }
  }
  const tailA = firstNonZeroSegment(pa, shared);
  if (tailA !== null) {
    return tailA;
  }
  const tailB = firstNonZeroSegment(pb, shared);
  if (tailB !== null) {
    return -tailB;
  }
  return 0;
}

export function sortWbsItems(items: WbsItem[]): WbsItem[] {
  return [...items].sort((x, y) => compareWbsNo(x.no, y.no));
}