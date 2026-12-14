import type { WorkStatus } from "@/domain/types";

const LABELS: Record<WorkStatus, string> = {
  not_started: "未着手",
  in_progress: "作業中",
  complete: "完了",
};

export function workStatusLabel(status: WorkStatus): string {
  return LABELS[status];
}