import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Repository } from "@/app/repository";
import type { DailyMemo, WbsItem } from "@/domain/types";
import { WbsScreen } from "@/ui/WbsScreen";

function makeRepo(overrides: Partial<Repository> = {}): Repository {
  const items: WbsItem[] = [];
  const memos: DailyMemo[] = [];
  return {
    listWbs: async () => [...items],
    addWbs: async (item) => {
      items.push({ ...item });
    },
    updateWbs: async (item) => {
      const i = items.findIndex((w) => w.no === item.no);
      if (i >= 0) {
        items[i] = { ...item };
      }
    },
    getDailyMemo: async () => null,
    saveDailyMemo: async () => {},
    listDailyMemos: async () => [...memos],
    ...overrides,
  };
}

function cellText(row: HTMLElement, columnIndex: number): string {
  const cells = within(row).getAllByRole("cell");
  return cells[columnIndex]?.textContent ?? "";
}

describe("WbsScreen", () => {
  const today = "2026-03-10";
  const memos: DailyMemo[] = [
    {
      date: "2026-03-10",
      issues: "",
      notes: "",
      entries: [{ wbsNo: "1", percent: 40, note: "" }],
    },
    {
      date: "2026-03-01",
      issues: "",
      notes: "",
      entries: [{ wbsNo: "1", percent: 10, note: "" }],
    },
  ];

  it("shows today updated badge and blocks paste when WBS exists", async () => {
    const items: WbsItem[] = [{ no: "1", name: "設計", assignee: "A" }];
    const onItemsChanged = vi.fn();
    render(
      <WbsScreen
        repository={makeRepo()}
        items={items}
        memos={memos}
        today={today}
        onItemsChanged={onItemsChanged}
      />,
    );
    expect(screen.getByTestId("wbs-today-1")).toHaveTextContent("今日更新");
    expect(screen.getByTestId("wbs-paste-disabled")).toBeInTheDocument();
  });

  it("shows today badge only on rows updated today", () => {
    const items: WbsItem[] = [
      { no: "1", name: "updated", assignee: "A" },
      { no: "2", name: "quiet", assignee: "B" },
    ];
    const todayMemos: DailyMemo[] = [
      {
        date: today,
        issues: "",
        notes: "",
        entries: [{ wbsNo: "1", percent: 10, note: "" }],
      },
    ];
    render(
      <WbsScreen
        repository={makeRepo()}
        items={items}
        memos={todayMemos}
        today={today}
        onItemsChanged={vi.fn()}
      />,
    );
    expect(screen.getByTestId("wbs-today-1")).toBeInTheDocument();
    expect(screen.queryByTestId("wbs-today-2")).not.toBeInTheDocument();
  });

  it("shows status labels and progress columns at percent boundaries", () => {
    const items: WbsItem[] = [
      { no: "0", name: "zero", assignee: "A" },
      { no: "1", name: "one", assignee: "A" },
      { no: "99", name: "n99", assignee: "A" },
      { no: "100", name: "done", assignee: "A" },
    ];
    const boundaryMemos: DailyMemo[] = [
      {
        date: "2026-01-01",
        issues: "",
        notes: "",
        entries: [
          { wbsNo: "0", percent: 0, note: "" },
          { wbsNo: "1", percent: 0, note: "" },
        ],
      },
      {
        date: "2026-01-02",
        issues: "",
        notes: "",
        entries: [{ wbsNo: "1", percent: 1, note: "" }],
      },
      {
        date: "2026-03-10",
        issues: "",
        notes: "",
        entries: [
          { wbsNo: "0", percent: 0, note: "" },
          { wbsNo: "1", percent: 1, note: "" },
          { wbsNo: "99", percent: 99, note: "" },
          { wbsNo: "100", percent: 100, note: "" },
        ],
      },
      {
        date: "2026-02-01",
        issues: "",
        notes: "",
        entries: [{ wbsNo: "100", percent: 100, note: "" }],
      },
    ];
    render(
      <WbsScreen
        repository={makeRepo()}
        items={items}
        memos={boundaryMemos}
        today="2026-03-10"
        onItemsChanged={vi.fn()}
      />,
    );
    const row0 = screen.getByTestId("wbs-row-0");
    expect(cellText(row0, 7)).toBe("0");
    expect(cellText(row0, 8)).toBe("未着手");
    expect(cellText(row0, 5)).toBe("");
    expect(cellText(row0, 6)).toBe("");

    const row1 = screen.getByTestId("wbs-row-1");
    expect(cellText(row1, 7)).toBe("1");
    expect(cellText(row1, 8)).toBe("作業中");
    expect(cellText(row1, 5)).toBe("2026-01-02");
    expect(cellText(row1, 6)).toBe("");

    const row99 = screen.getByTestId("wbs-row-99");
    expect(cellText(row99, 7)).toBe("99");
    expect(cellText(row99, 8)).toBe("作業中");

    const row100 = screen.getByTestId("wbs-row-100");
    expect(cellText(row100, 7)).toBe("100");
    expect(cellText(row100, 8)).toBe("完了");
    expect(cellText(row100, 5)).toBe("2026-02-01");
    expect(cellText(row100, 6)).toBe("2026-02-01");
  });

  it("adds row after validation", async () => {
    const user = userEvent.setup();
    const repo = makeRepo();
    const reload = vi.fn();
    const { rerender } = render(
      <WbsScreen repository={repo} items={[]} memos={[]} today={today} onItemsChanged={reload} />,
    );
    const addSection = screen.getByRole("region", { name: "作業の追加" });
    await user.type(within(addSection).getByLabelText("番号"), "2");
    await user.type(within(addSection).getByLabelText("作業"), "実装");
    await user.type(within(addSection).getByLabelText("担当"), "Bob");
    await user.click(screen.getByRole("button", { name: "追加" }));
    expect(reload).toHaveBeenCalled();
    const list = await repo.listWbs();
    rerender(
      <WbsScreen repository={repo} items={list} memos={[]} today={today} onItemsChanged={reload} />,
    );
    expect(screen.getByTestId("wbs-row-2")).toBeInTheDocument();
  });

  it("shows validation error on bad add and duplicate number", async () => {
    const user = userEvent.setup();
    const items: WbsItem[] = [{ no: "1", name: "exist", assignee: "A" }];
    render(
      <WbsScreen
        repository={makeRepo()}
        items={items}
        memos={[]}
        today={today}
        onItemsChanged={vi.fn()}
      />,
    );
    const addSection = screen.getByRole("region", { name: "作業の追加" });
    await user.type(within(addSection).getByLabelText("番号"), "bad");
    await user.type(within(addSection).getByLabelText("作業"), "x");
    await user.click(screen.getByRole("button", { name: "追加" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/番号の書式が不正/);

    await user.clear(within(addSection).getByLabelText("番号"));
    await user.type(within(addSection).getByLabelText("番号"), "1");
    await user.click(screen.getByRole("button", { name: "追加" }));
    expect(screen.getByRole("alert")).toHaveTextContent("番号 1 は既に登録されています");
  });

  it("edits existing row and shows validation error on bad save", async () => {
    const user = userEvent.setup();
    const items: WbsItem[] = [{ no: "1", name: "old", assignee: "A" }];
    const repo = makeRepo({
      listWbs: async () => [...items],
      updateWbs: async (item) => {
        const index = items.findIndex((w) => w.no === item.no);
        if (index >= 0) {
          items[index] = { ...item };
        }
      },
    });
    const reload = vi.fn();
    render(
      <WbsScreen repository={repo} items={items} memos={[]} today={today} onItemsChanged={reload} />,
    );
    const row = screen.getByTestId("wbs-row-1");
    await user.click(within(row).getByRole("button", { name: "編集" }));
    const nameInput = within(row).getByLabelText("1 作業");
    await user.clear(nameInput);
    await user.type(nameInput, "new name");
    await user.click(within(row).getByRole("button", { name: "保存" }));
    expect(reload).toHaveBeenCalled();
    expect((await repo.listWbs())[0]?.name).toBe("new name");

    await user.click(within(row).getByRole("button", { name: "編集" }));
    const startInput = within(row).getByLabelText("1 予定開始");
    await user.clear(startInput);
    await user.type(startInput, "2026-02-02");
    const endInput = within(row).getByLabelText("1 予定終了");
    await user.clear(endInput);
    await user.type(endInput, "2026-02-01");
    await user.click(within(row).getByRole("button", { name: "保存" }));
    expect(within(row).getByRole("alert")).toHaveTextContent(
      "予定開始は予定終了以前である必要があります",
    );
  });

  it("keeps register disabled until preview succeeds", () => {
    render(
      <WbsScreen repository={makeRepo()} items={[]} memos={[]} today={today} onItemsChanged={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: "登録" })).toBeDisabled();
  });

  it("shows planned dates in the table", () => {
    const items: WbsItem[] = [
      {
        no: "1",
        name: "task",
        assignee: "A",
        plannedStart: "2026-01-01",
        plannedEnd: "2026-01-31",
      },
    ];
    render(
      <WbsScreen repository={makeRepo()} items={items} memos={[]} today={today} onItemsChanged={vi.fn()} />,
    );
    const row = screen.getByTestId("wbs-row-1");
    expect(within(row).getByText("2026-01-01")).toBeInTheDocument();
    expect(within(row).getByText("2026-01-31")).toBeInTheDocument();
  });

  it("does not register when preview has zero rows", async () => {
    const user = userEvent.setup();
    const reload = vi.fn();
    const addWbs = vi.fn();
    render(
      <WbsScreen
        repository={makeRepo({ addWbs })}
        items={[]}
        memos={[]}
        today={today}
        onItemsChanged={reload}
      />,
    );
    fireEvent.change(screen.getByLabelText("貼り付けテキスト"), { target: { value: "\n" } });
    await user.click(screen.getByRole("button", { name: "プレビュー" }));
    expect(screen.queryByTestId("wbs-paste-preview-count")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "登録" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "登録" }));
    expect(addWbs).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it("clears stale preview when paste text changes after preview (F1)", async () => {
    const user = userEvent.setup();
    const repo = makeRepo();
    const reload = vi.fn();
    render(
      <WbsScreen repository={repo} items={[]} memos={[]} today={today} onItemsChanged={reload} />,
    );
    const area = screen.getByLabelText("貼り付けテキスト");
    fireEvent.change(area, { target: { value: "1\ttask one\tA\t\t\n" } });
    await user.click(screen.getByRole("button", { name: "プレビュー" }));
    expect(screen.getByTestId("wbs-paste-preview-count")).toBeInTheDocument();

    fireEvent.change(area, { target: { value: "9\ttask nine\tB\t\t\n" } });
    expect(screen.queryByTestId("wbs-paste-preview-count")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "登録" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "プレビュー" }));
    await user.click(screen.getByRole("button", { name: "登録" }));
    const saved = await repo.listWbs();
    expect(saved).toHaveLength(1);
    expect(saved[0]?.no).toBe("9");
    expect(saved[0]?.name).toBe("task nine");
    expect(saved.some((w) => w.no === "1")).toBe(false);
  });

  it("paste preview reports row errors and successful register persists rows", async () => {
    const user = userEvent.setup();
    const repo = makeRepo();
    const reload = vi.fn();
    render(
      <WbsScreen repository={repo} items={[]} memos={[]} today={today} onItemsChanged={reload} />,
    );
    const area = screen.getByLabelText("貼り付けテキスト");
    fireEvent.change(area, { target: { value: "bad\trow" } });
    await user.click(screen.getByRole("button", { name: "プレビュー" }));
    expect(screen.getByTestId("wbs-paste-errors")).toHaveTextContent("1行目: 列が不足しています（5列必要）");

    fireEvent.change(area, {
      target: { value: "1\ta\tAlice\t\t\n2\tb\t\t\t\n" },
    });
    await user.click(screen.getByRole("button", { name: "プレビュー" }));
    await user.click(screen.getByRole("button", { name: "登録" }));
    const saved = await repo.listWbs();
    expect(saved).toHaveLength(2);
    expect(saved.map((w) => w.no)).toEqual(["1", "2"]);
    expect(saved[0]?.assignee).toBe("Alice");
    expect(saved[1]?.assignee).toBe("");
    expect(reload).toHaveBeenCalled();
  });

  it("allows add with empty assignee", async () => {
    const user = userEvent.setup();
    const repo = makeRepo();
    render(
      <WbsScreen repository={repo} items={[]} memos={[]} today={today} onItemsChanged={vi.fn()} />,
    );
    const addSection = screen.getByRole("region", { name: "作業の追加" });
    await user.type(within(addSection).getByLabelText("番号"), "5");
    await user.type(within(addSection).getByLabelText("作業"), "solo");
    await user.click(screen.getByRole("button", { name: "追加" }));
    const saved = await repo.listWbs();
    expect(saved[0]?.assignee).toBe("");
  });
});