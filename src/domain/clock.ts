let todayOverride: string | undefined;

/** テスト用に「今日」を固定する。`undefined` で端末のローカル日付に戻す。 */
export function setTodayOverride(date: string | undefined): void {
  todayOverride = date;
}

export function getTodayLocalDate(): string {
  if (todayOverride !== undefined) {
    return todayOverride;
  }
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}