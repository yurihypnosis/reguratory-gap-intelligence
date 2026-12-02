# 00. Index

このファイルは、hookやスキルがタスクに応じてコンテキストを絞り込む際に参照する「トピック → 関連ファイル」の対応表である。エントリはプロジェクトの進行に応じて追記していく。

## 対応表

| トピック名 | 関連docsファイルパス | 関連コードパス |
| --- | --- | --- |
| eQMS全体（モジュール構成・要求ID） | [docs/PRD_eqms.md](PRD_eqms.md) | |
| MVP：SOPアップロードとギャップ分析 | [docs/PRD_mvp-gap-analysis.md](PRD_mvp-gap-analysis.md)、[docs/FEATURE_mvp-gap-analysis.md](FEATURE_mvp-gap-analysis.md)、[docs/TEST_mvp-gap-analysis.md](TEST_mvp-gap-analysis.md) | `client/src/pages/`、`client/src/domain/`、`client/e2e/mvp-gap-analysis.spec.ts` |
| 文書管理：版管理・改訂承認 | [docs/FEATURE_document-control.md](FEATURE_document-control.md)、[docs/TEST_document-control.md](TEST_document-control.md) | `client/src/pages/VersionsPage.tsx`、`client/e2e/document-control.spec.ts` |
| CAPA管理 | [docs/FEATURE_capa.md](FEATURE_capa.md)、[docs/TEST_capa.md](TEST_capa.md) | `client/src/pages/CapaListPage.tsx`、`client/src/pages/CapaDetailPage.tsx`、`client/e2e/capa.spec.ts` |
| 監査証跡 | [docs/FEATURE_audit-trail.md](FEATURE_audit-trail.md)、[docs/TEST_audit-trail.md](TEST_audit-trail.md) | `client/src/pages/AuditPage.tsx`、`client/e2e/audit-trail.spec.ts` |
| 共通の操作性（確認・通知・入力保持・保存先の明示） | [docs/FEATURE_ux-common.md](FEATURE_ux-common.md)、[docs/TEST_ux-common.md](TEST_ux-common.md) | `client/src/components/Ui.tsx`、`client/src/useDraft.ts`、`client/e2e/ux-common.spec.ts` |

### 列定義

- **トピック名**: 機能・概念・作業領域を表す短いラベル
- **関連docsファイルパス**: そのトピックに関連するドキュメント（`docs/PRD_xxx.md` など）へのパス
- **関連コードパス**: そのトピックに関連する実装コードへのパス（技術スタック未定のため現時点では空欄）

個別のPRD/機能仕様/アーキテクチャ設計/テスト設計文書が作成され次第、このファイルに行を追加する。
