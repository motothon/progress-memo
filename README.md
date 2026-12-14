# progress-memo（進捗メモ）

Tauri 2 + Vite + React + TypeScript で作る Windows 向けインストール型の進捗メモアプリの土台です。

## 前提

- Node.js 22 系推奨
- Tauri デスクトップ開発時は [Tauri prerequisites](https://tauri.app/start/prerequisites/)（Windows では MSVC など）

## 起動

### Web モード（ブラウザ）

SQLite の代わりにメモリ + `localStorage` を使います。画面開発やテスト向けです。

```bash
npm ci
npm run dev
```

ブラウザで `http://localhost:1420` を開きます。

### Tauri（デスクトップ）

```bash
npm ci
npm run tauri dev
```

配布用ビルド（NSIS / MSI）は `npm run tauri build` です。GitHub Actions では `Windows Tauri Build` workflow を手動実行できます。

## 開発コマンド

```bash
npm run lint
npm run typecheck
npm test
npm run build:web
npm run mutate
```

層構成・契約・変異テストの詳細は [AGENTS.md](./AGENTS.md) を参照してください。