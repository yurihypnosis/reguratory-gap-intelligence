# テスト設計書: 文書管理（版管理・改訂承認）

雛形: [07_TEST_DESIGN.md](07_TEST_DESIGN.md)

## 1. 対象機能仕様参照

[FEATURE_document-control.md](FEATURE_document-control.md)

## 2. テスト方針

- 受け入れ基準（AC-document-control-01〜08）を、利用者の操作に沿ったE2Eテストで検証する。
- 画面に表示される文言・状態で結果を判定する。各テストは独立して実行でき、登録済みSOPがない状態から始める。

## 3. テストケース一覧

- **TC-document-control-01**（対応：AC-01）
  - Given: SOPを登録し、改訂版を1件登録している
  - When: S3で版履歴を見る
  - Then: 版1（有効）と版2（下書き）が、登録日・登録者とともに表示され、版2が版1より上に並ぶ

- **TC-document-control-02**（対応：AC-02）
  - Given: S3を開いている
  - When: 改訂版ファイルと改訂内容の説明を入力して登録する
  - Then: 新しい版が「下書き」で版履歴に追加される

- **TC-document-control-03**（対応：AC-02、必須項目・形式）
  - Given: S3を開いている
  - When: ファイルも説明も入力せずに登録する／対応しない形式のファイルで登録する
  - Then: 登録されず、未入力の項目ごと、または形式が許可されていない旨のエラーが表示される

- **TC-document-control-04**（対応：AC-03）
  - Given: 「下書き」の版がある
  - When: 承認を依頼する
  - Then: その版が「承認待ち」になる

- **TC-document-control-05**（対応：AC-04）
  - Given: 「承認待ち」の版がある
  - When: 「承認」を選ぶ
  - Then: その版が「有効」、それまでの有効版が「旧版」になり、承認者と日時が表示される

- **TC-document-control-06**（対応：AC-05）
  - Given: 「承認待ち」の版がある
  - When: 理由を入力せずに「差戻し」を選ぶ
  - Then: 差戻されず、理由の入力を求めるエラーが表示される

- **TC-document-control-07**（対応：AC-05、差戻しの実行）
  - Given: 「承認待ち」の版がある
  - When: 理由を入力して「差戻し」を選ぶ
  - Then: その版が「差戻し」になり、理由が表示される。有効版は変わらない

- **TC-document-control-08**（対応：AC-06）
  - Given: 版2を承認した後、版3を承認して、版2が「旧版」になっている
  - When: 版履歴から版2を選ぶ
  - Then: 版2のファイル名・改訂内容の説明と、承認者・承認日時が表示される

- **TC-document-control-09**（対応：AC-07）
  - Given: 改訂版の登録、承認依頼、承認、差戻しを行った
  - When: S6の監査証跡を見る
  - Then: それぞれの操作が、操作者・日時・対象とともに記録されている

- **TC-document-control-10**（対応：AC-08）
  - Given: S3を開いている
  - When: キーボードのみで、版の選択、改訂版の登録、承認依頼、承認を操作する
  - Then: 全て実行できる

- **TC-document-control-11**（対応：NFR-A11Y-01）
  - Given: S3を開いている
  - When: 自動のアクセシビリティ検査を行い、S1からS3へ移動する
  - Then: 重大な違反が検出されず、ページのタイトルがS3の名称に変わり、見出しにフォーカスが移る

## 4. トレーサビリティ表

| 受け入れ基準ID | テストケースID |
| --- | --- |
| AC-document-control-01 | TC-01 |
| AC-document-control-02 | TC-02、TC-03 |
| AC-document-control-03 | TC-04 |
| AC-document-control-04 | TC-05 |
| AC-document-control-05 | TC-06、TC-07 |
| AC-document-control-06 | TC-08 |
| AC-document-control-07 | TC-09 |
| AC-document-control-08 | TC-10 |
| （NFR-A11Y-01） | TC-11 |

TC-* は `TC-document-control-*` の略記。

## 5. テストデータ・フィクスチャ方針

- 改訂版のファイルは、テスト内で作る小さなテキストファイルを使う。
- 対応形式・サイズ上限は [config.ts](../client/src/config.ts) の仮の値を参照する。
- 承認者の識別は未実装のため、操作者は固定のデモ利用者になる（OQ-2）。

## 6. オープンクエスチョン

1. 申請者本人による承認の扱いが決まった後の、TC-05の前提の見直し。
2. 多段承認が決まった後の、承認テストの追加。
