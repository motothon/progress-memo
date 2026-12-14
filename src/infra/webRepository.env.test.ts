import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

describe("WebRepository corrupted storage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("falls back to empty state when JSON is invalid", async () => {
    localStorage.setItem("progress-memo:v1", "{not-json");
    const repo = new WebRepository();
    expect(await repo.listWbs()).toEqual([]);
  });
});