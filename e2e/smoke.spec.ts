import { test } from "@playwright/test";
import { attachConsoleGuard } from "./helpers/console-guard";
import { expectAppReady, walkAllScreens } from "./helpers/navigation";

test.describe("smoke", () => {
  test("起動・4画面ナビ・リロード後も起動する", async ({ page }) => {
    const guard = attachConsoleGuard(page);
    await page.goto("/");

    await expectAppReady(page);
    await walkAllScreens(page);

    await page.reload();
    await expectAppReady(page);
    await page.getByRole("button", { name: "WBS", exact: true }).click();
    await page.getByRole("heading", { level: 2, name: "WBS", exact: true }).waitFor();

    guard.assertClean();
  });
});