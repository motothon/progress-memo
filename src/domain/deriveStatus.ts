import type { WorkStatus } from "@/domain/types";

export function deriveStatus(percent: number): WorkStatus {
  if (!Number.isInteger(percent)) {
    throw new RangeError(`percent must be an integer: ${percent}`);
  }
  if (percent < 0 || percent > 100) {
    throw new RangeError(`percent must be between 0 and 100: ${percent}`);
  }
  if (percent === 0) {
    return "not_started";
  }
  if (percent === 100) {
    return "complete";
  }
  return "in_progress";
}