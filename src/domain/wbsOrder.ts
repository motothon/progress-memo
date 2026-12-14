import type { WbsItem } from "@/domain/types";

function padWbsSegments(segments: number[], length: number): number[] {
  const padded = segments.slice();
  // Stryker disable EqualityOperator: `<= length` は余分な 0 パディングのみで比較結果は変わらない
  while (padded.length < length) {
    padded.push(0);
  }
  // Stryker restore EqualityOperator
  return padded;
}

export function compareWbsNo(a: string, b: string): number {
  const pa = a.split(".").map((part) => Number(part));
  const pb = b.split(".").map((part) => Number(part));
  const len = Math.max(pa.length, pb.length);
  const left = padWbsSegments(pa, len);
  const right = padWbsSegments(pb, len);
  // Stryker disable EqualityOperator: `i <= len` はパディング済みの範囲外走査のみで比較結果は変わらない
  for (let i = 0; i < len; i += 1) {
    const va = left[i]!;
    const vb = right[i]!;
    if (va !== vb) {
      return va - vb;
    }
  }
  // Stryker restore EqualityOperator
  return 0;
}

export function sortWbsItems(items: WbsItem[]): WbsItem[] {
  return [...items].sort((x, y) => compareWbsNo(x.no, y.no));
}