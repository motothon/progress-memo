import { useEffect, useState } from "react";
import type { Repository } from "@/app/repository";
import { AppShell } from "@/ui/AppShell";
import type { ScreenId } from "@/ui/screens";

export type ProgressMemoAppProps = {
  createRepository: () => Promise<Repository>;
};

export function ProgressMemoApp({ createRepository }: ProgressMemoAppProps) {
  const [repository, setRepository] = useState<Repository | null>(null);
  const [screen, setScreen] = useState<ScreenId>("today");

  useEffect(() => {
    void createRepository().then(setRepository);
  }, [createRepository]);

  if (!repository) {
    return <p>読み込み中…</p>;
  }

  return <AppShell active={screen} onNavigate={setScreen} repository={repository} />;
}