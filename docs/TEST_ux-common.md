# テスト設計書: 共通の操作性

雛形: [07_TEST_DESIGN.md](07_TEST_DESIGN.md)

## 1. 対象機能仕様参照

[FEATURE_ux-common.md](FEATURE_ux-common.md)

## 2. テスト方針

AC-ux-common-01〜06 を、E2Eで検証する。各テストは登録済みSOPがない状態から始める。

## 3. テストケース一覧

- **TC-ux-common-01**（対応：AC-01）
  - Given: SOPを1件登録している
  - When: 画面を見て、「データを書き出す」を選ぶ
  - Then: 「このブラウザの中にだけ保存」と表示され、SOP名と登録したファイルの内容を含むファイルが保存される

- **TC-ux-common-02**（対応：AC-02）
  - Given: 未判定のギャップがある
  - When: 「確定する」を選び、キャンセルする。再度選び、実行する
  - Then: キャンセルでは未判定のまま、実行では確定になる

- **TC-ux-common-03**（対応：AC-02）
  - Given: 理由を入力していない
  - When: 「却下する」を選ぶ
  - Then: 確認ダイアログは開かず、理由のエラーが表示される

- **TC-ux-common-04**（対応：AC-03）
  - Given: 承認待ちの版がある
  - When: 「承認する」を選び、実行する。別の版で「差戻す」を選び、実行する
  - Then: それぞれ確認ダイアログを経て、有効・差戻しになる

- **TC-ux-common-05**（対応：AC-03）
  - Given: 完了できる状態のCAPAがある
  - When: 「完了にする」を選び、キャンセルする。再度選び、実行する
  - Then: キャンセルでは対応中のまま、実行では完了になる

- **TC-ux-common-06**（対応：AC-04）
  - Given: SOPを登録した、改訂版を登録した、ギャップを確定した
  - When: 画面を見る
  - Then: それぞれの完了メッセージが表示される。別の画面へ移ると消える

- **TC-ux-common-07**（対応：AC-04）
  - Given: 必須項目が空のフォームがある
  - When: 登録する
  - Then: 「入力内容に3件の誤りがあります。」が表示され、フォーカスが移る

- **TC-ux-common-08**（対応：AC-05）
  - Given: SOP名と文書番号を入力途中である
  - When: CAPA一覧へ移って戻る。再読み込みする。登録に成功する
  - Then: 移動と再読み込みの後も入力が残っており、登録に成功すると空になる

- **TC-ux-common-09**（対応：AC-05）
  - Given: CAPAの原因分析を編集中である
  - When: 別の画面へ移って戻る
  - Then: 編集中の内容が残っている

- **TC-ux-common-10**（対応：AC-06）
  - Given: 確認ダイアログが開いている
  - When: Escを押す。再度開き、Tabを押し続ける
  - Then: Escで閉じてフォーカスが元の操作に戻る。Tabはダイアログの外へ出ない

- **TC-ux-common-11**（対応：NFR-A11Y-01）
  - Given: 確認ダイアログが開いている
  - When: 自動のアクセシビリティ検査を行う
  - Then: 重大な違反が検出されない

## 4. トレーサビリティ表

| 受け入れ基準ID | テストケースID |
| --- | --- |
| AC-ux-common-01 | TC-01 |
| AC-ux-common-02 | TC-02、TC-03 |
| AC-ux-common-03 | TC-04、TC-05 |
| AC-ux-common-04 | TC-06、TC-07 |
| AC-ux-common-05 | TC-08、TC-09 |
| AC-ux-common-06 | TC-10 |
| （NFR-A11Y-01） | TC-11 |

TC-* は `TC-ux-common-*` の略記。

## 5. テストデータ・フィクスチャ方針

[TEST_mvp-gap-analysis.md](TEST_mvp-gap-analysis.md) と同じ固定のデモ結果を使う。

## 6. オープンクエスチョン

1. 書き出しの取り込みを提供した後の、復元のテスト追加。
