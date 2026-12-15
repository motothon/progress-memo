import type { OverallProgressSummary } from "@/domain/wbsProgress";

export type OverallProgressDisplayProps = {
  summary: OverallProgressSummary;
  testId?: string;
};

export function OverallProgressDisplay({ summary, testId }: OverallProgressDisplayProps) {
  if (summary.current === null) {
    return (
      <span data-testid={testId}>全体 —</span>
    );
  }
  return (
    <span data-testid={testId}>
      <div>全体 {summary.current}%</div>
      {summary.previous !== null && summary.deltaLabel !== null ? (
        <div>
          前回 {summary.previous}% → 今日 {summary.current}%（{summary.deltaLabel}）
        </div>
      ) : null}
    </span>
  );
}