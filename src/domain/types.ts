export type WbsItem = {
  no: string;
  name: string;
  assignee: string;
  plannedStart?: string;
  plannedEnd?: string;
};

export type MemoEntry = {
  wbsNo: string;
  percent: number;
  note: string;
};

export type DailyMemo = {
  date: string;
  entries: MemoEntry[];
  issues: string;
  notes: string;
};

export type WorkStatus = "not_started" | "in_progress" | "complete";