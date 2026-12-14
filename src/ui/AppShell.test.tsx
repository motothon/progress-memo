import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { AppShell } from "@/ui/AppShell";

function Harness() {
  const [active, setActive] = useState<"today" | "wbs" | "review" | "excel">("today");
  const repo = {
    listWbs: async () => [],
    addWbs: async () => {},
    updateWbs: async () => {},
    getDailyMemo: async () => null,
    saveDailyMemo: async () => {},
    listDailyMemos: async () => [],
  };
  return <AppShell active={active} onNavigate={setActive} repository={repo} />;
}

describe("AppShell", () => {
  it("switches placeholder screens from the nav", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    expect(screen.getByRole("heading", { level: 2, name: "今日のメモ" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "今日のメモ" })).toHaveClass("active");

    await user.click(screen.getByRole("button", { name: "WBS" }));
    expect(screen.getByRole("heading", { level: 2, name: "WBS" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "WBS" })).toHaveClass("active");
    expect(screen.getByRole("button", { name: "WBS" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "今日のメモ" })).not.toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("button", { name: "今日のメモ" })).not.toHaveClass("active");

    await user.click(screen.getByRole("button", { name: "要確認" }));
    expect(screen.getByRole("heading", { level: 2, name: "要確認" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Excel出力" }));
    expect(screen.getByRole("heading", { level: 2, name: "Excel出力" })).toBeInTheDocument();
  });
});