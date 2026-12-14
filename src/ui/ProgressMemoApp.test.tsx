import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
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

    render(<ProgressMemoApp createRepository={createRepository} />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1, name: "進捗メモ" })).toBeInTheDocument();
    });
    expect(createRepository).toHaveBeenCalledOnce();

    await user.click(screen.getByRole("button", { name: "WBS" }));
    expect(screen.getByRole("heading", { level: 2, name: "WBS" })).toBeInTheDocument();
  });
});