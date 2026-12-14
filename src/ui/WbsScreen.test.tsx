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

  it("shows validation error on bad add", async () => {
    const user = userEvent.setup();
    render(
      <WbsScreen repository={makeRepo()} items={[]} memos={[]} today={today} onItemsChanged={vi.fn()} />,
    );
    const addSection = screen.getByRole("region", { name: "作業の追加" });
    await user.type(within(addSection).getByLabelText("番号"), "bad");
    await user.type(within(addSection).getByLabelText("作業"), "x");
    await user.type(within(addSection).getByLabelText("担当"), "y");
    await user.click(screen.getByRole("button", { name: "追加" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/番号/);
  });

  it("edits existing row", async () => {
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

  it("paste preview success and failure", async () => {
    const user = userEvent.setup();
    const reload = vi.fn();
    render(
      <WbsScreen repository={makeRepo()} items={[]} memos={[]} today={today} onItemsChanged={reload} />,
    );
    const area = screen.getByLabelText("貼り付けテキスト");
    fireEvent.change(area, { target: { value: "1\ta\tA\t\t\n" } });
    await user.click(screen.getByRole("button", { name: "プレビュー" }));
    expect(screen.getByTestId("wbs-paste-preview-count")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "登録" }));
    expect(reload).toHaveBeenCalled();

    fireEvent.change(area, { target: { value: "bad\trow" } });
    await user.click(screen.getByRole("button", { name: "プレビュー" }));
    expect(screen.getByTestId("wbs-paste-errors")).toBeInTheDocument();
  });
});