import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

const screens = [
  { nav: "今日のメモ", title: "今日のメモ" },
  { nav: "WBS", title: "WBS" },
  { nav: "要確認", title: "要確認" },
  { nav: "Excel出力", title: "Excel出力" },
] as const;

export async function expectAppReady(page: Page): Promise<void> {
  await expect(page.getByRole("heading", { level: 1, name: "進捗メモ" })).toBeVisible();
  await expect(page.getByTestId("app-shell")).toBeVisible();
}

export async function walkAllScreens(page: Page): Promise<void> {
  for (const { nav, title } of screens) {
    await page.getByRole("button", { name: nav }).click();
    await expect(page.getByRole("heading", { level: 2, name: title })).toBeVisible();
    await expect(page.getByRole("button", { name: nav })).toHaveAttribute("aria-current", "page");
  }
}