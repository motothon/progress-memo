# 進捗メモ — エージェント向けガイド

## 技術構成

- デスクトップ: Tauri 2（Windows インストーラ NSIS / MSI）
- フロント: Vite + React + TypeScript（`strict`）
- 永続化: Tauri 内は `tauri-plugin-sql`（SQLite）。Web モードはメモリ + `localStorage`
- Rust: プラグイン登録のみ（独自 `#[tauri::command]` は置かない）

## コマンド

| コマンド | 用途 |
| --- | --- |
| `npm ci` | 依存インストール |
| `npm run dev` | Web / Vite 開発サーバ（ポート 1420） |
| `npm run tauri dev` | Tauri 内蔵ブラウザで起動 |
| `npm run lint` | ESLint（層の依存ルール含む） |
| `npm run typecheck` | TypeScript |
| `npm test` | Vitest + Testing Library |
| `npm run build:web` | 静的 Web ビルド |
| `npm run mutate` | Stryker（`origin/main` 差分の変更ファイルのみ） |
| `npm run tauri build` | Windows インストーラ（手動 / `windows-build` workflow） |

## 層と依存

| 層 | 役割 | import してよい相手 |
| --- | --- | --- |
| `src/domain` | 型・純関数 | なし |
| `src/app` | ユースケース・`Repository` 口 | `domain` のみ |
| `src/infra` | 保存実装 | `domain`, `app` |
| `src/ui` | React UI・`ProgressMemoApp` | `domain`, `app`（`infra` 不可） |
| `src/main.tsx` | エントリ（`createRuntimeRepository` の注入のみ） | すべて |

ESLint `no-restricted-imports` で違反時は lint 失敗。

## 共通契約（`src/domain`）

- `WbsItem` — `no`（`"3.2"` 形式・一意・数値セグメント順）、`name`, `assignee`, 任意の `plannedStart` / `plannedEnd`（`YYYY-MM-DD`）
- `DailyMemo` — `date`（ローカル日付 `YYYY-MM-DD`）、`entries`, `issues`, `notes`。1 日 1 件・同日再保存は上書き
- `MemoEntry` — `wbsNo`, `percent`（0–100 整数）, `note`（複数行可）
- 状態: `deriveStatus(percent)` — 0 未着手 / 1–99 作業中 / 100 完了。範囲外は `RangeError`

## Web モード

`window.__TAURI_INTERNALS__` が無いときは `WebRepository`。あるときは `SqliteRepository`（`createRuntimeRepository`）。

## 変異テスト（Stryker）

- ランナー: `@stryker-mutator/vitest-runner`
- **数える mutator のみ**: `EqualityOperator`, `ConditionalExpression`, `LogicalOperator`, `ArithmeticOperator`, `BooleanLiteral`, `UnaryOperator`（それ以外は `excludedMutators`）
- **閾値**: `break: 100`
- **対象**: `npm run mutate` が `origin/main...HEAD` の差分から `src/**` の本番コードのみ（`*.test.*` と `src-tauri` 除外）
- **差分から外すが mutate 対象になりうるファイル**: `src/infra/runtime.ts` は `runtime.test.ts` でモックテストする（Tauri 薄い接続の `src/infra/tauri/**` のみ恒久除外）
- **`scripts/run-stryker.mjs` で差分対象から除外する型・宣言のみのファイル**: `src/app/repository.ts`, `src/domain/types.ts`, `src/ui/screens.tsx`, `src/vite-env.d.ts`, `src/test/setup.ts`

## PR 本文のルール

- 何をなぜ変えたか、確認方法
- テスト件数は書かず「CI 緑、Stryker 100（手元）」程度に留める
- 意図した等価変異があれば理由を書く
- 差分が 500 行超（`package-lock.json` と生成物除く）なら理由を書く