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
├── client/
│   └── .gitkeep
└── server/
    └── .gitkeep
```

`docs/` 配下には、[02_DEVELOPMENT_GUIDELINES.md](02_DEVELOPMENT_GUIDELINES.md) の命名規則に従って個別のPRD・機能仕様書・アーキテクチャ設計書・テスト設計書（`docs/PRD_<slug>.md` など）が今後追加されていく想定である。`docs/` 配下にサブフォルダは作らず、フラットな構成を維持する。

`client/`、`server/` は現時点では空で、技術スタックが決定し実装が始まった段階で中身が追加される。
