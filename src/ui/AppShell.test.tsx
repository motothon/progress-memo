import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import type { DailyMemo } from "@/domain/types";
import { AppShell } from "@/ui/AppShell";

const memos: DailyMemo[] = [
  {
    date: "2026-04-01",
    issues: "",
    notes: "",
    entries: [
      { wbsNo: "1", percent: 100, note: "" },
      { wbsNo: "2", percent: 0, note: "" },
    ],
  },
];

const items = [
  { no: "1", name: "one", assignee: "A" },
  { no: "2", name: "two", assignee: "B" },
];

function Harness() {
  const [active, setActive] = useState<"today" | "wbs" | "review" | "excel">("wbs");
  const repo = {
    listWbs: async () => items,
    addWbs: async () => {},
    updateWbs: async () => {},
    getDailyMemo: async () => null,
    saveDailyMemo: async () => {},
    listDailyMemos: async () => memos,
  };
  return (
    <AppShell
      active={active}
      onNavigate={setActive}
      repository={repo}
      items={items}
      memos={memos}
      today="2026-04-01"
      onDataChanged={() => {}}
    />
  );
}

describe("AppShell", () => {
  it("shows overall progress in header and nav", () => {
    render(<Harness />);
    expect(screen.getByTestId("overall-progress-header")).toHaveTextContent("全体 50%");
    expect(screen.getByTestId("overall-progress")).toHaveTextContent("全体 50%");
    expect(screen.getByRole("button", { name: "WBS" })).toHaveClass("active");
    expect(screen.getByRole("button", { name: "今日のメモ" })).not.toHaveClass("active");
    expect(screen.getByRole("button", { name: "今日のメモ" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(screen.getByRole("button", { name: "WBS" })).toHaveAttribute("aria-current", "page");
  });

  it("shows dash when no WBS items", () => {
    const repo = {
      listWbs: async () => [],
      addWbs: async () => {},
      updateWbs: async () => {},
      getDailyMemo: async () => null,
      saveDailyMemo: async () => {},
      listDailyMemos: async () => [],
    };
    render(
      <AppShell
        active="wbs"
        onNavigate={() => {}}
        repository={repo}
        items={[]}
        memos={[]}
        today="2026-04-01"
        onDataChanged={() => {}}
      />,
    );
    expect(screen.getByTestId("overall-progress-header")).toHaveTextContent("全体 —");
  });

  it("shows previous overall delta when memos exist before today", () => {
    const withPrevious: DailyMemo[] = [
      {
        date: "2026-03-31",
        issues: "",
        notes: "",
        entries: [
          { wbsNo: "1", percent: 0, note: "" },
          { wbsNo: "2", percent: 0, note: "" },
        ],
      },
      ...memos,
    ];
    render(
      <AppShell
        active="wbs"
        onNavigate={() => {}}
        repository={{
          listWbs: async () => items,
          addWbs: async () => {},
          updateWbs: async () => {},
          getDailyMemo: async () => null,
          saveDailyMemo: async () => {},
          listDailyMemos: async () => withPrevious,
        }}
        items={items}
        memos={withPrevious}
        today="2026-04-01"
        onDataChanged={() => {}}
      />,
    );
    expect(screen.getByTestId("overall-progress")).toHaveTextContent("前回 0% → 今日 50%（+50）");
  });

  it("switches all four screens from the nav", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    expect(screen.getByRole("heading", { level: 2, name: "WBS" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "WBS" })).toHaveClass("active");
    expect(screen.getByRole("button", { name: "WBS" })).toHaveAttribute("aria-current", "page");

    await user.click(screen.getByRole("button", { name: "今日のメモ" }));
    expect(screen.getByRole("heading", { level: 2, name: "今日のメモ" })).toBeInTheDocument();
    expect(screen.queryByTestId("wbs-screen")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "今日のメモ" })).toHaveClass("active");
    expect(screen.getByRole("button", { name: "今日のメモ" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "WBS" })).not.toHaveClass("active");

    await user.click(screen.getByRole("button", { name: "要確認" }));
    expect(screen.getByRole("heading", { level: 2, name: "要確認" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "要確認" })).toHaveClass("active");

    await user.click(screen.getByRole("button", { name: "Excel出力" }));
    expect(screen.getByRole("heading", { level: 2, name: "Excel出力" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Excel出力" })).toHaveClass("active");

    await user.click(screen.getByRole("button", { name: "WBS" }));
    expect(screen.getByTestId("wbs-screen")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "WBS" })).toHaveClass("active");
  });
});