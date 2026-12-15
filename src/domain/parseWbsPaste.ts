import type { WbsItem } from "@/domain/types";
import { isValidWbsNoFormat, normalizePlannedDate, validateWbsFields } from "@/domain/validateWbs";

export type PasteRowError = { row: number; reason: string };

export type ParseWbsPasteResult =
  | { ok: true; items: WbsItem[] }
  | { ok: false; errors: PasteRowError[] };

export function parseWbsPaste(text: string, existingNos: readonly string[]): ParseWbsPasteResult {
  const lines = text.split(/\r?\n/);
  const errors: PasteRowError[] = [];
  const items: WbsItem[] = [];
  const seenNos = new Set<string>(existingNos);

  for (let index = 0; index < lines.length; index += 1) {
    const lineNumber = index + 1;
    const line = lines[index]!;
    if (line.trim() === "") {
      continue;
    }
    const cells = line.split("\t");
    if (cells.length < 5) {
      errors.push({ row: lineNumber, reason: "列が不足しています（5列必要）" });
      continue;
    }
    const [noRaw, nameRaw, assigneeRaw, startRaw, endRaw] = cells;
    if (index === 0 && noRaw!.trim() === "番号") {
      continue;
    }
    const no = noRaw!.trim();
    if (!isValidWbsNoFormat(no)) {
      errors.push({ row: lineNumber, reason: "番号の書式が不正（貼り付け）" });
      continue;
    }
    if (seenNos.has(no)) {
      errors.push({ row: lineNumber, reason: `番号 ${no} が重複しています` });
      continue;
    }
    const startNorm = normalizePlannedDate(startRaw ?? "");
    if (startNorm === null) {
      errors.push({ row: lineNumber, reason: "予定開始の日付が不正です" });
      continue;
    }
    const endNorm = normalizePlannedDate(endRaw ?? "");
    if (endNorm === null) {
      errors.push({ row: lineNumber, reason: "予定終了の日付が不正です" });
      continue;
    }
    const validated = validateWbsFields({
      no,
      name: nameRaw ?? "",
      assignee: assigneeRaw ?? "",
      plannedStart: startNorm,
      plannedEnd: endNorm,
    });
    if (!validated.ok) {
      errors.push({ row: lineNumber, reason: validated.reason });
      continue;
    }
    seenNos.add(no);
    items.push(validated.item);
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, items };
}