import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { WbsItem } from "@/domain/types";
import { ProgressMemoApp } from "@/ui/ProgressMemoApp";

describe("ProgressMemoApp", () => {
  it("loads repository then renders navigation", async () => {
    const user = userEvent.setup();
    const createRepository = vi.fn(async () => ({
      listWbs: async () => [],
      addWbs: async () => {},
      updateWbs: async () => {},
      getDailyMemo: async () => null,
      saveDailyMemo: async () => {},
      listDailyMemos: async () => [],
    }));

    render(<ProgressMemoApp createRepository={createRepository} today="2026-01-01" />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1, name: "進捗メモ" })).toBeInTheDocument();
    });
    expect(createRepository).toHaveBeenCalledOnce();

    await user.click(screen.getByRole("button", { name: "WBS" }));
    expect(screen.getByRole("heading", { level: 2, name: "WBS" })).toBeInTheDocument();
  });

  it("refreshes the WBS list and overall progress after adding from WBS screen", async () => {
    const user = userEvent.setup();
    const store: WbsItem[] = [];
    const createRepository = vi.fn(async () => ({
      listWbs: async () => [...store],
      addWbs: async (item: WbsItem) => {
        store.push({ ...item });
      },
      updateWbs: async () => {},
      getDailyMemo: async () => null,
      saveDailyMemo: async () => {},
      listDailyMemos: async () => [
        {
          date: "2026-06-15",
          issues: "",
          notes: "",
          entries: [],
        },
      ],
    }));

    render(<ProgressMemoApp createRepository={createRepository} today="2026-06-15" />);
    await waitFor(() => {
      expect(screen.getByTestId("overall-progress")).toHaveTextContent("全体 —");
    });

    await user.click(screen.getByRole("button", { name: "WBS" }));
    const addSection = screen.getByRole("region", { name: "作業の追加" });
    await user.type(within(addSection).getByLabelText("番号"), "1");
    await user.type(within(addSection).getByLabelText("作業"), "new task");
    await user.click(screen.getByRole("button", { name: "追加" }));

    await waitFor(() => {
      expect(screen.getByTestId("wbs-row-1")).toBeInTheDocument();
    });
    expect(screen.getByTestId("overall-progress")).toHaveTextContent("全体 0%");
    expect(screen.getByTestId("overall-progress-header")).toHaveTextContent("全体 0%");
  });
});