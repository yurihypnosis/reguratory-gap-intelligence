# テスト設計書: MVP — SOPアップロードとギャップ分析

雛形: [07_TEST_DESIGN.md](07_TEST_DESIGN.md)

## 1. 対象機能仕様参照

[FEATURE_mvp-gap-analysis.md](FEATURE_mvp-gap-analysis.md)

## 2. テスト方針

- 受け入れ基準（AC-mvp-gap-analysis-01〜11）を、利用者の操作に沿ったE2Eテストで検証する。1つのACに1つ以上のテストケースを対応させる。
- 画面操作はキーボードとマウスで行い、画面に表示される文言・状態で結果を判定する。
- 各テストは独立して実行でき、他のテストの結果に依存しない。

## 3. テストケース一覧

- **TC-mvp-gap-analysis-01**（対応：AC-01）
  - Given: S1を開いている
  - When: 対応形式のファイル、SOP名、文書番号を入力して登録する
  - Then: 一覧にそのSOPが「未分析」で表示される

- **TC-mvp-gap-analysis-02**（対応：AC-02）
  - Given: S1で登録操作をしている
  - When: 対応しない形式のファイルを選ぶ
  - Then: 登録されず、形式が許可されていない旨のエラーが表示される

- **TC-mvp-gap-analysis-03**（対応：AC-02）
  - Given: S1で登録操作をしている
  - When: サイズ上限を超えるファイルを選ぶ
  - Then: 登録されず、サイズが上限を超えている旨のエラーが表示される

- **TC-mvp-gap-analysis-04**（対応：AC-03）
  - Given: 文書番号「SOP-001」のSOPが登録済みである
  - When: 同じ文書番号で別のSOPを登録する
  - Then: 登録されず、文書番号の重複を示すエラーが表示される

- **TC-mvp-gap-analysis-05**（対応：AC-01、必須項目）
  - Given: S1を開いている
  - When: SOP名・文書番号・ファイルを入力せずに登録する
  - Then: 登録されず、未入力の項目ごとにエラーが表示される

- **TC-mvp-gap-analysis-06**（対応：AC-04）
  - Given: 「未分析」のSOPがある
  - When: 対象規格を選んで分析を実行する
  - Then: 状態が「分析中」になり、完了後に「分析済み」になる

- **TC-mvp-gap-analysis-07**（対応：AC-04、必須項目）
  - Given: 「未分析」のSOPがある
  - When: 対象規格を選ばずに分析を実行する
  - Then: 実行されず、対象規格の選択を求めるエラーが表示される

- **TC-mvp-gap-analysis-08**（対応：AC-05）
  - Given: 分析が失敗するSOPがある
  - When: 分析を実行する
  - Then: 状態が「失敗」になり、再実行できる

- **TC-mvp-gap-analysis-09**（対応：AC-05）
  - Given: 状態が「失敗」のSOPがある
  - When: 再実行する
  - Then: 分析が再び行われ、状態が「分析済み」になる

- **TC-mvp-gap-analysis-10**（対応：AC-06）
  - Given: 分析済みのSOPのS2を開いている
  - When: ギャップを1件選ぶ
  - Then: 規格の条項番号と要求内容、SOP側の該当箇所、ギャップの内容が表示される

- **TC-mvp-gap-analysis-11**（対応：AC-07）
  - Given: 分析結果にギャップが0件のSOPのS2を開いている
  - When: 画面を見る
  - Then: 「ギャップは検出されませんでした」と表示される。確認済みにできる

- **TC-mvp-gap-analysis-12**（対応：AC-08）
  - Given: 未判定のギャップがある
  - When: 「確定」を選ぶ
  - Then: そのギャップが確定になり、判定者と日時が表示される

- **TC-mvp-gap-analysis-13**（対応：AC-09）
  - Given: 未判定のギャップがある
  - When: 理由を入力せずに「却下」を選ぶ
  - Then: 却下されず、理由の入力を求めるエラーが表示される

- **TC-mvp-gap-analysis-14**（対応：AC-09）
  - Given: 未判定のギャップがある
  - When: 理由を入力して「却下」を選ぶ
  - Then: そのギャップが却下になり、理由が表示される

- **TC-mvp-gap-analysis-15**（対応：AC-10）
  - Given: 全てのギャップの採否が済んでいる
  - When: S1の一覧を見る
  - Then: そのSOPの状態が「確認済み」になっている

- **TC-mvp-gap-analysis-16**（対応：AC-11）
  - Given: S1を開いている
  - When: キーボードのみで、登録、分析実行、結果の表示まで操作する
  - Then: 全て実行できる

- **TC-mvp-gap-analysis-17**（対応：AC-11）
  - Given: S2を開いている
  - When: キーボードのみで、ギャップの選択、確定・却下まで操作する
  - Then: 全て実行できる

- **TC-mvp-gap-analysis-18**（対応：NFR-A11Y-01）
  - Given: S1、S2のそれぞれを開いている
  - When: 自動のアクセシビリティ検査を行う
  - Then: 重大な違反が検出されない

- **TC-mvp-gap-analysis-19**（対応：AC-03）
  - Given: 文書番号「SOP-001」のSOPが登録済みである
  - When: 全角・小文字で書いた同じ番号（「ｓｏｐ-001」）で別のSOPを登録する
  - Then: 登録されず、文書番号の重複を示すエラーが表示される

- **TC-mvp-gap-analysis-20**（対応：NFR-A11Y-01）
  - Given: S1を開いている
  - When: S2へ移動する
  - Then: ページのタイトルがS2の名称に変わり、画面の見出しにフォーカスが移る

- **TC-mvp-gap-analysis-21**（対応：AC-12）
  - Given: SOPを登録して分析し、ギャップを1件確定している
  - When: 画面を再読み込みする
  - Then: S2で確定が1件のまま残っており、S1の一覧にもそのSOPが「分析済み」で残っている

- **TC-mvp-gap-analysis-22**（対応：AC-13）
  - Given: ファイル名「my-sop.txt」のSOPを登録し、画面を再読み込みした
  - When: 一覧の「ダウンロード」を選ぶ
  - Then: ファイル名「my-sop.txt」、登録時と同じ内容でダウンロードされる

## 4. トレーサビリティ表

| 受け入れ基準ID | テストケースID |
| --- | --- |
| AC-mvp-gap-analysis-01 | TC-01、TC-05 |
| AC-mvp-gap-analysis-02 | TC-02、TC-03 |
| AC-mvp-gap-analysis-03 | TC-04、TC-19 |
| AC-mvp-gap-analysis-04 | TC-06、TC-07 |
| AC-mvp-gap-analysis-05 | TC-08、TC-09 |
| AC-mvp-gap-analysis-06 | TC-10 |
| AC-mvp-gap-analysis-07 | TC-11 |
| AC-mvp-gap-analysis-08 | TC-12 |
| AC-mvp-gap-analysis-09 | TC-13、TC-14 |
| AC-mvp-gap-analysis-10 | TC-15 |
| AC-mvp-gap-analysis-11 | TC-16、TC-17 |
| AC-mvp-gap-analysis-12 | TC-21 |
| AC-mvp-gap-analysis-13 | TC-22 |
| （NFR-A11Y-01） | TC-18、TC-20 |

TC-* は `TC-mvp-gap-analysis-*` の略記。

## 5. 対象外（テストしないこと）とその理由

- AIによる分析の精度: 分析の中身はこの段階では固定のデモ結果であり、精度を検証する対象がないため。
- 実際のファイル内容の解析: 同上。
- 複数ブラウザ・モバイル端末での表示: 初期は1つのブラウザで検証する。

## 6. テストデータ・フィクスチャ方針

- 各テストの開始時に、登録済みSOPがない状態から始める。
- 対応形式、サイズ上限、対象規格は、仮の値を設定として一箇所で定義し、テストはその値を参照する（確定時に差し替える）。
- 分析の成功・失敗・ギャップ0件は、テスト用のファイル名で切り替える。この切り替えはテスト用のビルドにのみ存在し、通常のビルドには含まれない。

## 7. オープンクエスチョン

1. 対応するファイル形式・サイズ上限が確定した後のテストデータの見直し。
2. 実際の分析機能に差し替えた後の、分析結果の検証方法。
3. アクセシビリティの適合基準（レベル）が決まった後の、検査項目の見直し。
