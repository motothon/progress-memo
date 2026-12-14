export type ScreenId = "today" | "wbs" | "review" | "excel";

export const screens: { id: ScreenId; navLabel: string; title: string }[] = [
  { id: "today", navLabel: "今日のメモ", title: "今日のメモ" },
  { id: "wbs", navLabel: "WBS", title: "WBS" },
  { id: "review", navLabel: "要確認", title: "要確認" },
  { id: "excel", navLabel: "Excel出力", title: "Excel出力" },
];