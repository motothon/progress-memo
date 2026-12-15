import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

/** 検証で共通利用する固定日（ローカル日付 YYYY-MM-DD）。 */
export const FIXED_LOCAL_DATE = "2025-06-15";

/** Playwright の仮想クロックを固定し、ページ内の `Date` がその日付になる前提を作る。 */
export async function installFixedClock(
  page: Page,
  localDate = FIXED_LOCAL_DATE,
): Promise<void> {
  const [y, m, d] = localDate.split("-").map((part) => Number(part));
  const anchor = new Date(y!, m! - 1, d!, 12, 0, 0);
  await page.clock.install({ time: anchor });
}

/** ページ内 JS のローカル日付（アプリが `new Date()` を読む前提）が期待どおりか確かめる。 */
export async function expectPageLocalDate(page: Page, expected = FIXED_LOCAL_DATE): Promise<void> {
  const actual = await page.evaluate(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  });
  expect(actual).toBe(expected);
}