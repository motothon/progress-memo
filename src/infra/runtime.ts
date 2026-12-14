import type { Repository } from "@/app/repository";
import { WebRepository } from "@/infra/webRepository";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export async function createRuntimeRepository(): Promise<Repository> {
  if (isTauriRuntime()) {
    const { createTauriSqliteRepository } = await import("@/infra/tauri/createTauriSqliteRepository");
    return createTauriSqliteRepository();
  }
  return new WebRepository();
}