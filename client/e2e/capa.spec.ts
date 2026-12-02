// テスト設計書: docs/TEST_capa.md
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { analyzeAndOpen, confirmGap, createCapa, localDate, openLibrary, register, selectGap, ok } from './helpers';

test.beforeEach(async ({ page }) => {
  await openLibrary(page);
  await register(page);
  await analyzeAndOpen(page);
});

async function openCapa(page: Page, no = 'CAPA-001') {
  await page.getByRole('link', { name: /^CAPA-\d+を開く$/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'CAPA詳細' })).toBeVisible();
  await expect(page.getByText(`番号：${no}`)).toBeVisible();
}

async function adoptCause(page: Page) {
  await page.getByRole('button', { name: 'AIに原因の案を出してもらう' }).click();
  await page.getByRole('button', { name: 'この内容を採用する' }).click();
  await expect(page.getByText(/採用者：QA担当者（デモ）/)).toBeVisible();
}

test('TC-capa-01 確定したギャップからCAPAを起票できる', async ({ page }) => {
  await confirmGap(page, '7.3.9');
  await createCapa(page);
  await page.getByRole('link', { name: 'CAPA', exact: true }).click();
  const row = page.getByRole('row').filter({ hasText: 'CAPA-001' });
  await expect(row).toContainText('設計変更の記録手順を整備する');
  await expect(row).toContainText('設計管理手順書（SOP-001）');
  await expect(row).toContainText('条項 7.3.9');
  await expect(row).toContainText('山田太郎');
  await expect(row.getByText('起票済み', { exact: true })).toBeVisible();
});

test('TC-capa-02 確定でないギャップからは起票できない', async ({ page }) => {
  await selectGap(page, '7.3.9');
  await page.getByRole('button', { name: 'CAPAを起票' }).click();
  await expect(page.getByText('CAPAの起票には、ギャップの確定が必要です。')).toBeVisible();

  await selectGap(page, '4.2.4');
  await page.getByLabel('却下する場合の理由').fill('対象外');
  await page.getByRole('button', { name: '却下する' }).click();
  await ok(page);
  await page.getByRole('button', { name: 'CAPAを起票' }).click();
  await expect(page.getByText('CAPAの起票には、ギャップの確定が必要です。')).toBeVisible();
});

test('TC-capa-03 必須項目と期限のエラー', async ({ page }) => {
  await confirmGap(page, '7.3.9');
  await page.getByRole('button', { name: 'CAPAを起票' }).click();
  await expect(page.getByText('件名を入力してください。')).toBeVisible();
  await expect(page.getByText('担当者を入力してください。')).toBeVisible();
  await expect(page.getByText('期限を入力してください。')).toBeVisible();

  await page.getByLabel('件名').fill('件名');
  await page.getByLabel('担当者').fill('山田太郎');
  await page.getByLabel('期限').fill(localDate(-1));
  await page.getByRole('button', { name: 'CAPAを起票' }).click();
  await expect(page.getByText('期限は本日以降の日付にしてください。')).toBeVisible();
  await expect(page.getByRole('link', { name: /^CAPA-\d+を開く$/ })).toHaveCount(0);
});

test('TC-capa-04 同じギャップからは重複して起票できない', async ({ page }) => {
  await confirmGap(page, '7.3.9');
  await createCapa(page);
  await selectGap(page, '4.2.4');
  await selectGap(page, '7.3.9');
  await expect(page.getByText('このギャップからCAPA-001が起票されています。')).toBeVisible();
  await expect(page.getByRole('button', { name: 'CAPAを起票' })).toHaveCount(0);
});

test('TC-capa-05 状態・担当者・期限超過で絞り込める', async ({ page }) => {
  await confirmGap(page, '7.3.9');
  await createCapa(page, { clause: '7.3.9', title: '件名A', assignee: '山田太郎' });
  await confirmGap(page, '4.2.4');
  await createCapa(page, { clause: '4.2.4', title: '件名B', assignee: '佐藤花子' });
  // CAPA-002 を対応中にする（原因分析は不要）
  await page.getByRole('link', { name: 'CAPA-002を開く' }).click();
  await page.getByLabel('是正措置の内容').fill('手順を改訂する');
  await page.getByRole('button', { name: '対応中にする' }).click();
  await expect(page.getByText('状態：対応中')).toBeVisible();
  await page.getByRole('link', { name: 'CAPA', exact: true }).click();

  const rows = page.getByRole('row');
  await expect(rows.filter({ hasText: 'CAPA-001' })).toBeVisible();
  await expect(rows.filter({ hasText: 'CAPA-002' })).toBeVisible();

  await page.getByLabel('担当者').selectOption('佐藤花子');
  await expect(rows.filter({ hasText: 'CAPA-001' })).toHaveCount(0);
  await expect(rows.filter({ hasText: 'CAPA-002' })).toBeVisible();

  await page.getByLabel('担当者').selectOption('');
  await page.getByLabel('状態').selectOption('起票済み');
  await expect(rows.filter({ hasText: 'CAPA-001' })).toBeVisible();
  await expect(rows.filter({ hasText: 'CAPA-002' })).toHaveCount(0);

  await page.getByLabel('状態').selectOption('完了');
  await expect(page.getByText('該当するCAPAはありません。')).toBeVisible();
});

test('TC-capa-06 期限を過ぎた未完了のCAPAに「期限超過」と表示される', async ({ page }) => {
  await confirmGap(page, '7.3.9');
  await createCapa(page, { due: localDate(0) });
  await page.getByRole('link', { name: 'CAPA', exact: true }).click();
  const row = page.getByRole('row').filter({ hasText: 'CAPA-001' });
  await expect(row.getByText('期限超過')).toHaveCount(0); // 期限当日は超過ではない

  await page.clock.setFixedTime(new Date(Date.now() + 36 * 60 * 60 * 1000));
  await page.reload();
  await expect(row.getByText('期限超過')).toBeVisible();
  await page.getByLabel('期限超過のみ').check();
  await expect(row).toBeVisible();
});

test('TC-capa-07 AIの案は「AIの案」と明示され、採用するまで記録されない', async ({ page }) => {
  await confirmGap(page, '7.3.9');
  await createCapa(page);
  await openCapa(page);
  await expect(page.getByText('原因分析はまだ記録されていません。')).toBeVisible();
  await page.getByRole('button', { name: 'AIに原因の案を出してもらう' }).click();
  await expect(page.getByText('AIの案', { exact: true })).toBeVisible();
  await expect(page.getByLabel('なぜ1')).toHaveValue(/7\.3\.9/);
  await page.reload();
  await expect(page.getByText('原因分析はまだ記録されていません。')).toBeVisible();
});

test('TC-capa-08 編集して採用すると原因分析として記録される', async ({ page }) => {
  await confirmGap(page, '7.3.9');
  await createCapa(page);
  await openCapa(page);
  await page.getByRole('button', { name: 'AIに原因の案を出してもらう' }).click();
  await page.getByLabel('なぜ1').fill('設計変更の記録様式がなかったため');
  await page.getByRole('button', { name: 'この内容を採用する' }).click();
  await expect(page.getByText('なぜ1：設計変更の記録様式がなかったため')).toBeVisible();
  await expect(page.getByText(/採用者：QA担当者（デモ）/)).toBeVisible();
  await expect(page.getByText(/採用日時：\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}/)).toBeVisible();
  await page.reload();
  await expect(page.getByText('なぜ1：設計変更の記録様式がなかったため')).toBeVisible();
});

test('TC-capa-09 原因分析・是正措置・完了の確認内容がそろうと完了にできる', async ({ page }) => {
  await confirmGap(page, '7.3.9');
  await createCapa(page);
  await openCapa(page);
  await adoptCause(page);
  await page.getByLabel('是正措置の内容').fill('設計変更の記録様式を制定する');
  await page.getByRole('button', { name: '対応中にする' }).click();
  await expect(page.getByText('状態：対応中')).toBeVisible();
  await page.getByLabel('完了の確認内容').fill('様式を使った記録を確認した');
  await page.getByRole('button', { name: '完了にする' }).click();
  await ok(page);
  await expect(page.getByText('状態：完了')).toBeVisible();
  await expect(page.getByText(new RegExp(`完了日：${localDate(0).replaceAll('-', '/')}`))).toBeVisible();
  await expect(page.getByText('完了者：QA担当者（デモ）')).toBeVisible();
});

test('TC-capa-10 不足があると状態を進められない', async ({ page }) => {
  await confirmGap(page, '7.3.9');
  await createCapa(page);
  await openCapa(page);
  await page.getByRole('button', { name: '対応中にする' }).click();
  await expect(page.getByText('是正措置の内容を入力してください。')).toBeVisible();
  await expect(page.getByText('状態：起票済み')).toBeVisible();

  await page.getByLabel('是正措置の内容').fill('手順を改訂する');
  await page.getByRole('button', { name: '対応中にする' }).click();
  await expect(page.getByText('状態：対応中')).toBeVisible();
  await page.getByRole('button', { name: '完了にする' }).click();
  await expect(page.getByText('原因分析を採用してから完了にしてください。')).toBeVisible();
  await expect(page.getByText('完了の確認内容を入力してください。')).toBeVisible();
  await expect(page.getByText('状態：対応中')).toBeVisible();
});

test('TC-capa-11 キーボードのみで操作できる', async ({ page }) => {
  await confirmGap(page, '7.3.9');
  await createCapa(page);
  await page.getByRole('link', { name: 'CAPA', exact: true }).focus();
  await page.keyboard.press('Enter');
  await page.getByLabel('状態').focus();
  await page.keyboard.type('起'); // 先頭文字の入力で選択
  await expect(page.getByRole('row').filter({ hasText: 'CAPA-001' })).toBeVisible();
  await page.getByRole('link', { name: 'CAPA-001' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'CAPA詳細' })).toBeVisible();
  await page.getByRole('button', { name: 'AIに原因の案を出してもらう' }).focus();
  await page.keyboard.press('Enter');
  await page.getByLabel('なぜ1').focus();
  await page.keyboard.press('End');
  await page.keyboard.type('（編集）');
  await page.getByRole('button', { name: 'この内容を採用する' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(/（編集）/)).toBeVisible();
  await page.getByLabel('是正措置の内容').focus();
  await page.keyboard.type('手順を改訂する');
  await page.getByRole('button', { name: '対応中にする' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('状態：対応中')).toBeVisible();
});

test('TC-capa-12 アクセシビリティ検査（S4・S5）', async ({ page }) => {
  await confirmGap(page, '7.3.9');
  await createCapa(page);
  const serious = async () =>
    (await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
  await page.getByRole('link', { name: 'CAPA', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'CAPA一覧' })).toBeVisible();
  expect(await serious()).toEqual([]);
  await page.getByRole('link', { name: 'CAPA-001' }).click();
  await page.getByRole('button', { name: 'AIに原因の案を出してもらう' }).click();
  expect(await serious()).toEqual([]);
});
