# 03. リポジトリ構成

現時点のディレクトリ構成は以下の通り。構成が変わった際は、このファイルを最新状態に更新する運用とする。

```
reguratory-gap-intelligence/
├── .gitignore
├── README.md
├── CLAUDE.md
├── .claude/
│   ├── settings.json
│   ├── commands/                    # 空（.gitkeepのみ）
│   └── hooks/
│       └── resolve-context.sh
├── docs/
│   ├── 00_INDEX.md
│   ├── 01_PRD.md
│   ├── 02_DEVELOPMENT_GUIDELINES.md
│   ├── 03_REPOSITORY_STRUCTURE.md
│   ├── 04_FEATURE_DESIGN.md
│   ├── 05_ARCHITECTURE_DESIGN.md
│   ├── 06_GLOSSARIES.md
│   └── 07_TEST_DESIGN.md
├── client/                          # Vite + React + TypeScript
│   ├── e2e/                         # Playwright E2E（TC-* に対応）
│   ├── src/
│   │   ├── dads/                    # デジタル庁デザインシステムのコード（MIT、LICENSE同梱）。取り込みのみで編集しない
│   │   ├── components/              # 共通UI（レイアウト、状態チップ）
│   │   ├── domain/                  # 型、状態管理、デモ用の分析
│   │   ├── pages/                   # 画面（S1 SOPライブラリ、S2 ギャップ分析結果、S3 版履歴、S4・S5 CAPA、S6 監査証跡）
│   │   └── config.ts                # 仮設定（ファイル形式・サイズ上限・規格）
│   └── package.json
└── server/
    └── .gitkeep
```

`docs/` 配下には、[02_DEVELOPMENT_GUIDELINES.md](02_DEVELOPMENT_GUIDELINES.md) の命名規則に従って個別のPRD・機能仕様書・アーキテクチャ設計書・テスト設計書（`docs/PRD_<slug>.md` など）が今後追加されていく想定である。`docs/` 配下にサブフォルダは作らず、フラットな構成を維持する。

`client/` の起動とテストは、`client/` で `npm install` の後、`npm run dev`（開発サーバー）と `npm run test:e2e`（E2E）を使う。E2Eの初回は `npx playwright install chromium` が必要。`server/` は現時点では空である。
