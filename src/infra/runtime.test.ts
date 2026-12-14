import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const createTauriSqliteRepository = vi.fn(async () => ({
  listWbs: async () => [],
  addWbs: async () => {},
  updateWbs: async () => {},
  getDailyMemo: async () => null,
  saveDailyMemo: async () => {},
  listDailyMemos: async () => [],
}));

vi.mock("@/infra/tauri/createTauriSqliteRepository", () => ({
  createTauriSqliteRepository,
}));

describe("isTauriRuntime", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("is false when window is undefined", async () => {
    vi.stubGlobal("window", undefined);
    const { isTauriRuntime } = await import("@/infra/runtime");
    expect(isTauriRuntime()).toBe(false);
  });

  it("is false when Tauri internals are absent", async () => {
    vi.stubGlobal("window", {});
    const { isTauriRuntime } = await import("@/infra/runtime");
    expect(isTauriRuntime()).toBe(false);
  });
});

describe("runtime repository selection", () => {
  beforeEach(() => {
    createTauriSqliteRepository.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("selects WebRepository outside Tauri", async () => {
    vi.stubGlobal("window", {});
    const { createRuntimeRepository } = await import("@/infra/runtime");
    const repo = await createRuntimeRepository();
    await repo.listWbs();
    expect(createTauriSqliteRepository).not.toHaveBeenCalled();
  });

  it("selects SqliteRepository inside Tauri", async () => {
    vi.stubGlobal("window", { __TAURI_INTERNALS__: {} });
    const { createRuntimeRepository } = await import("@/infra/runtime");
    await createRuntimeRepository();
    expect(createTauriSqliteRepository).toHaveBeenCalledOnce();
  });
});