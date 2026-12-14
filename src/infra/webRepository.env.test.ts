import { afterEach, describe, expect, it, vi } from "vitest";
import { WebRepository } from "@/infra/webRepository";

describe("WebRepository without localStorage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps data in memory when localStorage is unavailable", async () => {
    vi.stubGlobal("localStorage", undefined);
    const repo = new WebRepository();
    await repo.addWbs({ no: "7", name: "memory-only", assignee: "Z" });
    expect(await repo.listWbs()).toHaveLength(1);
  });
});