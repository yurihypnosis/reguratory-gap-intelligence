# 02. 開発ガイドライン

このプロジェクトは仕様駆動開発×TDDのループで進める。本ファイルはそのループと、各工程で作成する文書の命名規則を定義する。

## 仕様駆動開発×TDDループ

```
PRD作成（01の雛形に基づく）
  → Feature Design作成（04の雛形に基づく）
  → Test Design作成（07の雛形に基づく。失敗するテストを先に定義）
  → 実装
  → Architecture Design作成・更新（05の雛形に基づく）
  → Repository Structure（03）更新
  → 00_INDEX.md 更新
```

各工程の文書は、対応する雛形（`docs/01_PRD.md`、`docs/04_FEATURE_DESIGN.md`、`docs/07_TEST_DESIGN.md`、`docs/05_ARCHITECTURE_DESIGN.md`）自体には追記せず、`docs/` 直下に個別ファイルとして作成する。この「雛形と実体を分離する」方式は、コンテキスト最小化（雛形は常に軽量に保ち、必要な個別文書だけを都度参照する）を狙った今回の設計判断であり、今後の運用状況に応じて見直してよい。

## 個別文書の命名規則

| 文書種別 | 雛形ファイル | 個別文書のファイル名 |
| --- | --- | --- |
| PRD | `docs/01_PRD.md` | `docs/PRD_<slug>.md` |
| 機能仕様書 | `docs/04_FEATURE_DESIGN.md` | `docs/FEATURE_<slug>.md` |
| アーキテクチャ設計書 | `docs/05_ARCHITECTURE_DESIGN.md` | `docs/ARCH_<slug>.md` |
| テスト設計書 | `docs/07_TEST_DESIGN.md` | `docs/TEST_<slug>.md` |

`<slug>` は対象機能・対象領域を表すkebab-caseの短い識別子とする（例：`docs/PRD_gap-analysis.md`）。

個別文書を作成・更新した際は、[00_INDEX.md](00_INDEX.md) にトピックとファイルパスの対応を追記すること。

## TDDゲートについて（TBD）

「テスト設計（07の雛形に基づく個別文書）が実装より先であること」を `.claude/hooks` 経由でhookとしてブロック（強制）するか、警告に留めるかは、本プロジェクトにおいて未定（TBD）である。判定ロジックの実装は本ガイドラインおよび現段階のコンテキストアーキテクチャ構築のスコープ外とする。
