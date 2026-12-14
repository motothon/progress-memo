import type { Repository } from "@/app/repository";
import type { DailyMemo, WbsItem } from "@/domain/types";
import { summarizeOverallProgress } from "@/domain/wbsProgress";
import { OverallProgressDisplay } from "@/ui/OverallProgressDisplay";
import { screens, type ScreenId } from "@/ui/screens";
import { WbsScreen } from "@/ui/WbsScreen";
import "./AppShell.css";

export type AppShellProps = {
  active: ScreenId;
  onNavigate: (id: ScreenId) => void;
  repository: Repository;
  items: WbsItem[];
  memos: DailyMemo[];
  onDataChanged: () => void;
  today: string;
};

export function AppShell({
  active,
  onNavigate,
  repository,
  items,
  memos,
  onDataChanged,
  today,
}: AppShellProps) {
  const summary = summarizeOverallProgress(items, memos, today);
  const current = screens.find((s) => s.id === active) ?? screens[0]!;

  return (
    <div className="app-shell" data-testid="app-shell">
      <header className="app-header">
        <h1>進捗メモ</h1>
        <div className="app-header-overall" data-testid="overall-progress-header">
          <OverallProgressDisplay summary={summary} />
        </div>
      </header>
      <div className="app-body">
        <nav className="app-nav" aria-label="メイン">
          <ul>
            {screens.map((screen) => (
              <li key={screen.id}>
                <button
                  type="button"
                  className={screen.id === active ? "active" : undefined}
                  aria-current={screen.id === active ? "page" : undefined}
                  onClick={() => onNavigate(screen.id)}
                >
                  {screen.navLabel}
                </button>
              </li>
            ))}
          </ul>
          <div className="overall-progress">
            <OverallProgressDisplay summary={summary} testId="overall-progress" />
          </div>
        </nav>
        <main className="app-main">
          <h2>{current.title}</h2>
          {active === "wbs" ? (
            <WbsScreen
              repository={repository}
              items={items}
              memos={memos}
              today={today}
              onItemsChanged={onDataChanged}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}