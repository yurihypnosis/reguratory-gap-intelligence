// テスト設計書: docs/TEST_ux-common.md
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { analyzeAndOpen, confirmGap, createCapa, dialog, ok, openLibrary, openVersions, register, registerRevision, selectGap, selectVersion, versionRow } from './helpers';

test.beforeEach(async ({ page }) => {
  await openLibrary(page);
});

test('TC-ux-common-01 保存先が表示され、データを書き出せる', async ({ page }) => {
  await register(page);
  await expect(page.getByText('このブラウザの中にだけ保存')).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'データを書き出す' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^rgi-backup_.*\.json$/);
  const json = JSON.parse(readFileSync((await file.path())!, 'utf8'));
  expect(json.sops[0].name).toBe('設計管理手順書');
  expect(Object.keys(json.files)).toHaveLength(1);
  expect(Buffer.from(Object.values<{ base64: string }>(json.files)[0].base64, 'base64').toString()).toBe('demo');
});

test('TC-ux-common-02 確定は確認ダイアログを経る', async ({ page }) => {
  await register(page);
  await analyzeAndOpen(page);
  await selectGap(page, '7.3.9');
  await page.getByRole('button', { name: '確定する' }).click();
  await expect(dialog(page)).toBeVisible();
  await dialog(page).getByRole('button', { name: 'キャンセル' }).click();
  await expect(page.getByText('判定：確定')).toHaveCount(0);
  await page.getByRole('button', { name: '確定する' }).click();
  await ok(page);
  await expect(page.getByText('判定：確定')).toBeVisible();
});

test('TC-ux-common-03 入力の不備は確認の前にエラーになる', async ({ page }) => {
  await register(page);
  await analyzeAndOpen(page);
  await page.getByRole('button', { name: '却下する' }).click();
  await expect(page.getByText('却下の理由を入力してください。')).toBeVisible();
  await expect(dialog(page)).toHaveCount(0);
});

test('TC-ux-common-04 承認・差戻しは確認ダイアログを経る', async ({ page }) => {
  await register(page);
  await openVersions(page);
  await registerRevision(page);
  await selectVersion(page, 2);
  await page.getByRole('button', { name: '承認を依頼する' }).click();
  await page.getByRole('button', { name: '承認する' }).click();
  await expect(dialog(page)).toBeVisible();
  await ok(page);
  await expect(versionRow(page, 2).getByText('有効', { exact: true })).toBeVisible();

  await registerRevision(page);
  await selectVersion(page, 3);
  await page.getByRole('button', { name: '承認を依頼する' }).click();
  await page.getByLabel('差戻しの理由').fill('不備');
  await page.getByRole('button', { name: '差戻す' }).click();
  await expect(dialog(page)).toBeVisible();
  await ok(page);
  await expect(versionRow(page, 3).getByText('差戻し', { exact: true })).toBeVisible();
});

test('TC-ux-common-05 完了は確認ダイアログを経る', async ({ page }) => {
  await register(page);
  await analyzeAndOpen(page);
  await confirmGap(page, '7.3.9');
  await createCapa(page);
  await page.getByRole('link', { name: /^CAPA-\d+を開く$/ }).click();
  await page.getByRole('button', { name: 'AIに原因の案を出してもらう' }).click();
  await page.getByRole('button', { name: 'この内容を採用する' }).click();
  await page.getByLabel('是正措置の内容').fill('手順を改訂する');
  await page.getByRole('button', { name: '対応中にする' }).click();
  await expect(page.getByText('状態：対応中')).toBeVisible();
  await page.getByLabel('完了の確認内容').fill('確認した');
  await page.getByRole('button', { name: '完了にする' }).click();
  await dialog(page).getByRole('button', { name: 'キャンセル' }).click();
  await expect(page.getByText('状態：対応中')).toBeVisible();
  await page.getByRole('button', { name: '完了にする' }).click();
  await ok(page);
  await expect(page.getByText('状態：完了')).toBeVisible();
});

test('TC-ux-common-06 操作の完了メッセージが表示され、画面を移ると消える', async ({ page }) => {
  await register(page);
  await expect(page.getByRole('status').filter({ hasText: 'SOPを登録しました。' })).toBeVisible();
  await openVersions(page);
  await registerRevision(page);
  await expect(page.getByRole('status').filter({ hasText: '改訂版（版 2）を登録しました。' })).toBeVisible();
  await page.getByRole('link', { name: 'SOPライブラリ' }).first().click();
  await analyzeAndOpen(page);
  await confirmGap(page, '7.3.9');
  await expect(page.getByRole('status').filter({ hasText: 'ギャップ（条項 7.3.9）を確定しました。' })).toBeVisible();
  await page.getByRole('link', { name: 'CAPA', exact: true }).click();
  await expect(page.getByText('を確定しました。')).toHaveCount(0);
});

test('TC-ux-common-07 入力に不備があるとエラー要約が表示されフォーカスが移る', async ({ page }) => {
  await page.getByRole('button', { name: '登録する' }).click();
  const summary = page.getByRole('alert').filter({ hasText: '入力内容に3件の誤りがあります。' });
  await expect(summary).toBeVisible();
  await expect(summary).toBeFocused();
});

test('TC-ux-common-08 入力途中の内容は画面移動・再読み込みで残り、登録で消える', async ({ page }) => {
  await page.getByLabel('SOP名').fill('入力途中のSOP');
  await page.getByLabel('文書番号').fill('SOP-777');
  await page.getByRole('link', { name: 'CAPA', exact: true }).click();
  await page.getByRole('link', { name: 'SOPライブラリ' }).first().click();
  await expect(page.getByLabel('SOP名')).toHaveValue('入力途中のSOP');
  await page.reload();
  await expect(page.getByLabel('文書番号')).toHaveValue('SOP-777');
  await register(page, { name: '入力途中のSOP', no: 'SOP-777' });
  await expect(page.getByLabel('SOP名')).toHaveValue('');
  await expect(page.getByLabel('文書番号')).toHaveValue('');
});

test('TC-ux-common-09 原因分析の編集中の内容は画面移動で残る', async ({ page }) => {
  await register(page);
  await analyzeAndOpen(page);
  await confirmGap(page, '7.3.9');
  await createCapa(page);
  await page.getByRole('link', { name: /^CAPA-\d+を開く$/ }).click();
  await page.getByRole('button', { name: 'AIに原因の案を出してもらう' }).click();
  await page.getByLabel('なぜ1').fill('編集中の原因');
  await page.getByRole('link', { name: 'CAPA', exact: true }).click();
  await page.getByRole('link', { name: 'CAPA-001' }).click();
  await expect(page.getByLabel('なぜ1')).toHaveValue('編集中の原因');
});

test('TC-ux-common-10 確認ダイアログをキーボードで操作できる', async ({ page }) => {
  await register(page);
  await analyzeAndOpen(page);
  await selectGap(page, '7.3.9');
  const trigger = page.getByRole('button', { name: '確定する' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(trigger).toBeFocused();

  await page.keyboard.press('Enter');
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => {
      const el = document.activeElement; // ブラウザの外（アドレス欄など）へ出たときは body になる
      return !el || el === document.body || !!el.closest('dialog');
    })).toBe(true);
  }
});

test('TC-ux-common-11 確認ダイアログにアクセシビリティ違反がない', async ({ page }) => {
  await register(page);
  await analyzeAndOpen(page);
  await selectGap(page, '7.3.9');
  await page.getByRole('button', { name: '確定する' }).click();
  await expect(dialog(page)).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
});
