# CLAUDE.md

プロジェクトメモリ。毎セッション読み込まれるため、詳細は `docs/` 配下の各ファイルに委譲し、本文は目次＋ポインタに留める。

## プロダクト概要

医療機器QA部門向けAI-powered eQMS「Regulatory Gap Intelligence」。中核はSOPの規制ギャップ分析。詳細は [README.md](README.md)、要求は [docs/PRD_eqms.md](docs/PRD_eqms.md) を参照。

## 開発方針

- 仕様駆動開発×TDD（PRD → Feature Design → Test Design → 実装 → Architecture Design、の順）
- コンテキスト最小化：必要な時だけファイルシステムから該当ドキュメントを参照する設計。全文書を常時読み込まない

## 現在のフェーズ

S1〜S6（SOPライブラリ、ギャップ分析結果、版履歴・承認、CAPA一覧・詳細、監査証跡）をクライアントのみで実装済み（分析とCAPAの原因分析案はデモ用の固定結果、AI・サーバー未接続。データは利用者のブラウザ内のIndexedDBに保存）。利用者の識別・役割は未実装で、操作者は固定のデモ利用者。PRDはドラフト。UIはデジタル庁デザインシステム（DADS）準拠。

## docs/ 配下の役割一覧

各ファイルの詳細は [docs/00_INDEX.md](docs/00_INDEX.md) を参照。

- [docs/01_PRD.md](docs/01_PRD.md) — PRD雛形・執筆ルール
- [docs/02_DEVELOPMENT_GUIDELINES.md](docs/02_DEVELOPMENT_GUIDELINES.md) — 仕様駆動開発×TDDループ、命名規則
- [docs/03_REPOSITORY_STRUCTURE.md](docs/03_REPOSITORY_STRUCTURE.md) — リポジトリ構成
- [docs/04_FEATURE_DESIGN.md](docs/04_FEATURE_DESIGN.md) — 機能仕様書雛形・執筆ルール
- [docs/05_ARCHITECTURE_DESIGN.md](docs/05_ARCHITECTURE_DESIGN.md) — アーキテクチャ設計書雛形・執筆ルール
- [docs/06_GLOSSARIES.md](docs/06_GLOSSARIES.md) — 用語集（生きた文書）
- [docs/07_TEST_DESIGN.md](docs/07_TEST_DESIGN.md) — テスト設計書雛形・執筆ルール

## TBD事項

- 技術スタック：クライアントは Vite + React 19 + TypeScript + Tailwind CSS 3 + DADS（`client/`）、E2Eは Playwright。サーバー・AI連携は未定
- 仮設定（要確定）：対応ファイル形式・サイズ上限・初期対応規格は `client/src/config.ts`
- TDDゲート（テスト設計が実装より先であることをhookで強制するか警告に留めるか）：未定
