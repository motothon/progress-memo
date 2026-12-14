import type { WbsItem } from "@/domain/types";

export function isValidWbsNoFormat(no: string): boolean {
  return /^\d+(\.\d+)*$/.test(no);
}

export function isValidCalendarParts(y: number, m: number, d: number): boolean {
  const dt = new Date(y, m - 1, d);
  const normalized = `${dt.getFullYear()}-${dt.getMonth() + 1}-${dt.getDate()}`;
  return normalized === `${y}-${m}-${d}`;
}

export function optionalPlannedField(raw: string | undefined): string | undefined {
  if (raw === undefined) {
    return undefined;
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return undefined;
  }
  return trimmed;
}

function parseIsoDate(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (!isValidCalendarParts(y, m, d)) {
    return null;
  }
  return value;
}

/** 貼り付け・フォーム用。不正なら null。空文字は undefined（未設定）。 */
export function normalizePlannedDate(raw: string): string | undefined | null {
  const trimmed = raw.trim();
  if (trimmed === "") {
    return undefined;
  }
  const iso = parseIsoDate(trimmed);
  if (iso !== null) {
    return iso;
  }
  const slash = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(trimmed);
  if (!slash) {
    return null;
  }
  const y = Number(slash[1]);
  const m = Number(slash[2]);
  const d = Number(slash[3]);
  if (!isValidCalendarParts(y, m, d)) {
    return null;
  }
  const mm = String(m).padStart(2, "0");
  const dd = String(d).padStart(2, "0");
  return `${y}-${mm}-${dd}`;
}

export type WbsFieldValidation = { ok: true; item: WbsItem } | { ok: false; reason: string };

export function validateWbsFields(input: {
  no: string;
  name: string;
  assignee: string;
  plannedStart?: string;
  plannedEnd?: string;
}): WbsFieldValidation {
  const no = input.no.trim();
  const name = input.name.trim();
  const assignee = input.assignee.trim();
  if (!isValidWbsNoFormat(no)) {
    return { ok: false, reason: "番号の書式が不正です（例: 3.2）" };
  }
  if (name === "") {
    return { ok: false, reason: "作業名を入力してください" };
  }
  if (assignee === "") {
    return { ok: false, reason: "担当を入力してください" };
  }
  let plannedStart = optionalPlannedField(input.plannedStart);
  let plannedEnd = optionalPlannedField(input.plannedEnd);
  if (plannedStart !== undefined) {
    const norm = normalizePlannedDate(plannedStart);
    if (norm === null) {
      return { ok: false, reason: "予定開始の日付が不正です" };
    }
    plannedStart = norm;
  }
  if (plannedEnd !== undefined) {
    const norm = normalizePlannedDate(plannedEnd);
    if (norm === null) {
      return { ok: false, reason: "予定終了の日付が不正です" };
    }
    plannedEnd = norm;
  }
  if (plannedStart !== undefined && plannedEnd !== undefined && plannedStart > plannedEnd) {
    return { ok: false, reason: "予定開始は予定終了以前である必要があります" };
  }
  const item: WbsItem = { no, name, assignee };
  if (plannedStart !== undefined) {
    item.plannedStart = plannedStart;
  }
  if (plannedEnd !== undefined) {
    item.plannedEnd = plannedEnd;
  }
  return { ok: true, item };
}

export function validateNewWbs(
  input: Parameters<typeof validateWbsFields>[0],
  existingNos: readonly string[],
): WbsFieldValidation {
  const base = validateWbsFields(input);
  if (!base.ok) {
    return base;
  }
  if (existingNos.includes(base.item.no)) {
    return { ok: false, reason: `番号 ${base.item.no} は既に登録されています` };
  }
  return base;
}