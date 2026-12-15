import { useCallback, useEffect, useState } from "react";
import type { Repository } from "@/app/repository";
import { getTodayLocalDate } from "@/app/localDate";
import type { DailyMemo, WbsItem } from "@/domain/types";
import { AppShell } from "@/ui/AppShell";
import type { ScreenId } from "@/ui/screens";

export type ProgressMemoAppProps = {
  createRepository: () => Promise<Repository>;
  today?: string;
};

export function ProgressMemoApp({ createRepository, today = getTodayLocalDate() }: ProgressMemoAppProps) {
  const [repository, setRepository] = useState<Repository | null>(null);
  const [items, setItems] = useState<WbsItem[]>([]);
  const [memos, setMemos] = useState<DailyMemo[]>([]);
  const [screen, setScreen] = useState<ScreenId>("today");

  const reloadData = useCallback(async (repo: Repository) => {
    const [wbs, daily] = await Promise.all([repo.listWbs(), repo.listDailyMemos()]);
    setItems(wbs);
    setMemos(daily);
  }, []);

  useEffect(() => {
    void createRepository().then(async (repo) => {
      setRepository(repo);
      await reloadData(repo);
    });
  }, [createRepository, reloadData]);

  if (!repository) {
    return <p>読み込み中…</p>;
  }

  return (
    <AppShell
      active={screen}
      onNavigate={setScreen}
      repository={repository}
      items={items}
      memos={memos}
      today={today}
      onDataChanged={() => void reloadData(repository)}
    />
  );
}