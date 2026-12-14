import { describe, expect, it, vi } from "vitest";
import { registerWbsPasteRows } from "@/app/registerWbsPaste";

describe("registerWbsPasteRows", () => {
  it("rejects empty rows before touching the repository", async () => {
    const addWbs = vi.fn();
    await expect(registerWbsPasteRows({ addWbs } as never, [])).rejects.toThrow(/行がありません/);
    expect(addWbs).not.toHaveBeenCalled();
  });

  it("adds every preview row", async () => {
    const addWbs = vi.fn();
    await registerWbsPasteRows(
      { addWbs } as never,
      [{ no: "1", name: "a", assignee: "A" }],
    );
    expect(addWbs).toHaveBeenCalledOnce();
  });
});