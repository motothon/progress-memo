import type { Repository } from "@/app/repository";
import { screens, type ScreenId } from "@/ui/screens";
import "./AppShell.css";

export type AppShellProps = {
  active: ScreenId;
  onNavigate: (id: ScreenId) => void;
  repository: Repository;
};

export function AppShell({ active, onNavigate, repository }: AppShellProps) {
  void repository;
  const current = screens.find((s) => s.id === active) ?? screens[0]!;

  return (
    <div className="app-shell" data-testid="app-shell">
      <header className="app-header">
        <h1>進捗メモ</h1>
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
          <div className="overall-progress" data-testid="overall-progress">
            全体進捗: —%
          </div>
        </nav>
        <main className="app-main">
          <h2>{current.title}</h2>
        </main>
      </div>
    </div>
  );
}