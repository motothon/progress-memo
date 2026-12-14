import { test } from "@playwright/test";
import { attachConsoleGuard } from "./helpers/console-guard";
import {
  FIXED_LOCAL_DATE,
  expectPageLocalDate,
  installFixedClock,
} from "./helpers/fixed-date";
import { expectAppReady } from "./helpers/navigation";

test.describe("fixed date", () => {
  test("固定クロックでページ内の今日が固定日になる", async ({ page }) => {
    const guard = attachConsoleGuard(page);
    await installFixedClock(page);
    await page.goto("/");

    await expectAppReady(page);
    await page.getByRole("button", { name: "今日のメモ", exact: true }).click();
    await expectPageLocalDate(page, FIXED_LOCAL_DATE);

    guard.assertClean();
  });
});