// テスト設計書: docs/TEST_document-control.md
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { approveRevision, openLibrary, openVersions, register, registerRevision, selectVersion, versionRow, ok } from './helpers';

test.beforeEach(async ({ page }) => {
  await openLibrary(page);
  await register(page);
  await openVersions(page);
});

test('TC-document-control-01 版履歴が新しい順に、登録日・登録者とともに表示される', async ({ page }) => {
  await registerRevision(page);
  const rows = page.getByRole('row');
  await expect(rows.nth(1)).toContainText('版 2');
  await expect(rows.nth(1)).toContainText('下書き');
  await expect(rows.nth(2)).toContainText('版 1');
  await expect(rows.nth(2)).toContainText('有効');
  await expect(rows.nth(2)).toContainText('QA担当者（デモ）');
  await expect(rows.nth(2)).toContainText(/\d{4}\/\d{2}\/\d{2}/);
});

test('TC-document-control-02 改訂版を登録すると「下書き」で追加される', async ({ page }) => {
  await registerRevision(page, { note: '手順2を追記' });
  await expect(versionRow(page, 2).getByText('下書き', { exact: true })).toBeVisible();
  await expect(page.getByText('手順2を追記')).toBeVisible();
});

test('TC-document-control-03 必須項目と形式のエラー', async ({ page }) => {
  await page.getByRole('button', { name: '改訂版を登録する' }).click();
  await expect(page.getByText('改訂版のファイルを選択してください。')).toBeVisible();
  await expect(page.getByText('改訂内容の説明を入力してください。')).toBeVisible();

  await registerRevision(page, { file: 'rev.exe' });
  await expect(page.getByText('許可されていないファイル形式です。')).toBeVisible();
  await expect(versionRow(page, 2)).toHaveCount(0);
});

test('TC-document-control-04 承認を依頼すると「承認待ち」になる', async ({ page }) => {
  await registerRevision(page);
  await selectVersion(page, 2);
  await page.getByRole('button', { name: '承認を依頼する' }).click();
  await expect(versionRow(page, 2).getByText('承認待ち', { exact: true })).toBeVisible();
});

test('TC-document-control-05 承認すると有効になり、それまでの有効版は旧版になる', async ({ page }) => {
  await approveRevision(page, 2);
  await expect(versionRow(page, 1).getByText('旧版', { exact: true })).toBeVisible();
  await expect(page.getByText('現在の有効版：版 2')).toBeVisible();
  await expect(versionRow(page, 2)).toContainText('QA担当者（デモ）');
  await expect(page.getByText(/承認日時：\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}/)).toBeVisible();
});

test('TC-document-control-06 理由なしの差戻しはエラーになる', async ({ page }) => {
  await registerRevision(page);
  await selectVersion(page, 2);
  await page.getByRole('button', { name: '承認を依頼する' }).click();
  await page.getByRole('button', { name: '差戻す' }).click();
  await expect(page.getByText('差戻しの理由を入力してください。')).toBeVisible();
  await expect(versionRow(page, 2).getByText('承認待ち', { exact: true })).toBeVisible();
});

test('TC-document-control-07 理由を入力して差戻すと「差戻し」になる', async ({ page }) => {
  await registerRevision(page);
  await selectVersion(page, 2);
  await page.getByRole('button', { name: '承認を依頼する' }).click();
  await page.getByLabel('差戻しの理由').fill('適用範囲の記載が不足');
  await page.getByRole('button', { name: '差戻す' }).click();
await ok(page);
  await expect(versionRow(page, 2).getByText('差戻し', { exact: true })).toBeVisible();
  await expect(page.getByText('差戻し理由：適用範囲の記載が不足')).toBeVisible();
  await expect(versionRow(page, 1).getByText('有効', { exact: true })).toBeVisible();
});

test('TC-document-control-08 旧版を選ぶと内容と承認記録が表示される', async ({ page }) => {
  await approveRevision(page, 2, { file: 'v2.txt', note: '第2版の改訂' });
  await approveRevision(page, 3, { file: 'v3.txt', note: '第3版の改訂' });
  await expect(versionRow(page, 2).getByText('旧版', { exact: true })).toBeVisible();
  await selectVersion(page, 2);
  await expect(page.getByText('ファイル名：v2.txt')).toBeVisible();
  await expect(page.getByText('改訂内容：第2版の改訂')).toBeVisible();
  await expect(page.getByText('承認者：QA担当者（デモ）')).toBeVisible();
  await expect(page.getByText(/承認日時：\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}/)).toBeVisible();
});

test('TC-document-control-09 登録・承認依頼・承認・差戻しが監査証跡に記録される', async ({ page }) => {
  await approveRevision(page, 2);
  await registerRevision(page);
  await selectVersion(page, 3);
  await page.getByRole('button', { name: '承認を依頼する' }).click();
  await page.getByLabel('差戻しの理由').fill('不備');
  await page.getByRole('button', { name: '差戻す' }).click();
await ok(page);
  await page.getByRole('link', { name: '監査証跡' }).click();
  for (const action of ['改訂版を登録', '承認を依頼', '版を承認', '版を差戻し']) {
    await expect(page.getByRole('row').filter({ hasText: action }).first()).toBeVisible();
  }
  await expect(page.getByRole('row').filter({ hasText: '版を承認' }).first()).toContainText('QA担当者（デモ）');
  await expect(page.getByRole('row').filter({ hasText: '版を承認' }).first()).toContainText('設計管理手順書（SOP-001）');
});

test('TC-document-control-10 キーボードのみで操作できる', async ({ page }) => {
  await page.locator('input[type="file"]').setInputFiles({ name: 'rev.txt', mimeType: 'text/plain', buffer: Buffer.from('rev') });
  await page.getByLabel('改訂内容の説明').focus();
  await page.keyboard.type('キーボード操作');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter'); // 改訂版を登録する
  const v2 = page.getByRole('button', { name: '版 2', exact: true });
  await expect(v2).toBeVisible();
  await v2.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: '承認を依頼する' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: '承認する' }).focus();
  await page.keyboard.press('Enter');
await ok(page);
  await expect(versionRow(page, 2).getByText('有効', { exact: true })).toBeVisible();
});

test('TC-document-control-11 アクセシビリティ検査と画面遷移', async ({ page }) => {
  await registerRevision(page);
  await selectVersion(page, 2);
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
  await expect(page).toHaveTitle('SOP詳細（版履歴・承認）｜Regulatory Gap Intelligence');
  await page.getByRole('link', { name: 'SOPライブラリ' }).first().click();
  await page.getByRole('row').filter({ hasText: 'SOP-001' }).getByRole('link', { name: '版履歴' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'SOP詳細（版履歴・承認）' })).toBeFocused();
});
