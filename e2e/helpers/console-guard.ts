import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

export type ConsoleGuard = {
  assertClean: () => void;
};

/** `console.error` と未処理の `pageerror` を記録し、テスト末尾で失敗させる。 */
export function attachConsoleGuard(page: Page): ConsoleGuard {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });

  return {
    assertClean() {
      expect(consoleErrors, `console.error:\n${consoleErrors.join("\n")}`).toEqual([]);
      expect(pageErrors, `pageerror:\n${pageErrors.join("\n")}`).toEqual([]);
    },
  };
}