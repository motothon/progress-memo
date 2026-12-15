---
name: verify-progress-memo
description: 進捗メモ（Web モード / Vite）を Playwright で起動し、画面操作どおりに挙動を確かめる。PR 検証・回帰確認・E2E 追加時に使う。
---

# 進捗メモ Web 検証（Playwright）

対象は **Web モードのみ**（`window.__TAURI_INTERNALS__` なし）。Chromium のみ。各テストは新しいブラウザコンテキスト（`localStorage` は空）。

## 起動と実行のコマンド

```bash
npm ci
npx playwright install chromium
npm run e2e
```

開発サーバは Playwright の `webServer` が自動起動する（`npx vite --port 5673 --strictPort --host 127.0.0.1`。手動起動も同じ）。待ち受けは `http://127.0.0.1:5673`。

## 日付の固定

- `e2e/helpers/fixed-date.ts` の `installFixedClock(page)` を **先に** 呼び、続けて `page.goto` する。
- 既定のローカル日付は `2025-06-15`（`FIXED_LOCAL_DATE`）。
- 画面に「今日の日付」テキストが出たら、その表示と `expectPageLocalDate` の両方で確認する。現状は UI に日付表示がなく、ページ内 JS の `Date` が固定されることを `fixed-date.spec.ts` で見ている。

## データの入れ方

| 手段 | 使うとき |
| --- | --- |
| UI 操作 | **原則これ**。WBS 追加・メモ保存・Excel 出力などユーザーと同じ手順。 |
| `localStorage` への直接書き込み | やむを得ないときのみ。キーは `src/infra/webRepository.ts` の保存キーと一致させる（定数が export されていなければ、PR で export を依頼するか UI で用意する）。アプリのドメイン型に合わせた JSON にする。 |

Excel の WBS 一括登録は **TSV を `paste` イベントで流す**（クリップボード API より `page.evaluate` で `ClipboardEvent` を dispatch するパターンを `e2e/` に helper 化してよい）。

## 画面ごとの確かめ方

後続タスクが **行と spec ファイルを足す** 前提。下表は初期のマップ。`e2e/*.spec.ts` に実装を増やし、ここを更新する。

| 画面 | 確認内容（観察できること） | 想定 spec / helper |
| --- | --- | --- |
| WBS | UI で追加・編集・一覧表示。Excel 貼り付けは TSV の paste。 | `e2e/wbs.spec.ts`（未作成） |
| 今日のメモ | 保存後に WBS 側へ進捗が反映される。同日再保存は上書き。同一メモ内の `wbsNo` 重複は保存不可（エラー表示または送信不可）。 | `e2e/daily-memo.spec.ts`（未作成） |
| 要確認 | 固定日付で (a)(b)(c) の境目とバッジ件数。`installFixedClock` 後に複数日のデータを UI で入れる。 | `e2e/review.spec.ts`（未作成） |
| Excel 出力 | Web ではブラウザのダウンロード。`page.waitForEvent('download')` で受け、`exceljs` でワークシートを読む。 | `e2e/excel-export.spec.ts`（未作成） |
| 統合 | 貼り付け登録 → 2 日分メモ → WBS 表示 → 要確認 → Excel の 1 本シナリオ。 | `e2e/integration.spec.ts`（未作成） |

**既にある smoke / 日付**

| spec | 内容 |
| --- | --- |
| `e2e/smoke.spec.ts` | 起動、4 画面ナビで h2 見出し、リロード後も起動。`console.error` / `pageerror` で失敗。 |
| `e2e/fixed-date.spec.ts` | 固定クロックと `expectPageLocalDate`。 |

### セレクタ方針

- ナビ・見出しの `name` は **完全一致**のため、常に `exact: true` を付ける（部分一致だとナビを壊しても spec が通ってしまう）。
- ナビ: `getByRole('button', { name: '今日のメモ', exact: true })` など `screens.tsx` の `navLabel` と一致させる。
- 見出し: `getByRole('heading', { level: 2, name: '…', exact: true })` と `title` を一致させる。
- `data-testid` は `app-shell` / `overall-progress` など既存のみ。増やすには `src/` 変更が要る場合は PR 所見に書く。

## 確かめられないこと

- Tauri 実機・WebView2 上の挙動
- Windows 固有 UI（ネイティブ保存ダイアログなど）
- `SqliteRepository` を UI から通すこと（Web モード E2E の対象外）

## 証拠の書き方

PR や検証メモには次を含める。

1. **コミット SHA**（または PR の head）
2. **実行コマンド**（上記 `npm run e2e` など）
3. **結果**（CI では workflow の `e2e` ジョブが緑であること）
4. **失敗時**: `test-results/` の trace（CI は失敗時のみ artifact、保持 3 日）。ローカルは `npx playwright show-trace <path>`。

## ナビ・見出しを壊すと E2E が落ちる（C5 の例）

`src/ui/screens.tsx` を変えずに検証だけしたいとき、一時的にローカルで次を試すと spec が意図どおり失敗する。

- `navLabel` `WBS` → `WBSX` → `e2e/helpers/navigation.ts` の `getByRole('button', { name: 'WBS', exact: true })` / `walkAllScreens` が失敗。
- `navLabel` `Excel出力` → `Excel出力X` → 同 helper の `Excel出力` ボタンが取れず失敗。
- 画面 `title` `要確認` → `要確認一覧`（ナビは `要確認` のまま）→ h2 の `getByRole('heading', { name: '要確認', exact: true })` が失敗。

本番 PR では `src/` を触らないルールのため、壊し方の確認はローカル作業用とする。

## Doctor（読み取り専用の健康診断）

1. `curl -sf http://127.0.0.1:5673` が HTML を返す（`webServer` 起動後）。
2. `data-testid="app-shell"` が DOM にある（`npx playwright test e2e/smoke.spec.ts --grep 起動` で代替可）。

## Cleanup

Playwright が `webServer` を止める。手動起動した Vite はそのターミナルで `Ctrl+C`。trace は `test-results/` に残る（`.gitignore` 済み）。