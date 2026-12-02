// テスト設計書: docs/TEST_audit-trail.md
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { analyzeAndOpen, confirmGap, localDate, openLibrary, register } from './helpers';

const OPERATOR = 'QA担当者（デモ）';

test.beforeEach(async ({ page }) => {
  await openLibrary(page);
  await register(page);
  await analyzeAndOpen(page);
  await confirmGap(page, '7.3.9');
  await page.getByRole('link', { name: '監査証跡' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '監査証跡' })).toBeVisible();
});

const rows = (page: import('@playwright/test').Page) => page.getByRole('row');

test('TC-audit-trail-01 ギャップの確定が記録される', async ({ page }) => {
  const row = rows(page).filter({ hasText: 'ギャップを確定' });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText(OPERATOR);
  await expect(row).toContainText('設計管理手順書（SOP-001）');
  await expect(row).toContainText(/\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}/);
});

test('TC-audit-trail-02 記録を編集・削除する操作はない', async ({ page }) => {
  await expect(page.getByText('記録は改変できません')).toBeVisible();
  await expect(page.getByRole('button', { name: /編集|削除|消去|修正/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /編集|削除|消去|修正/ })).toHaveCount(0);
});

test('TC-audit-trail-03 期間・操作者・操作の種類で絞り込める（古い順）', async ({ page }) => {
  await expect(rows(page).filter({ hasText: 'SOPを登録' })).toHaveCount(1);
  // 古い順：登録 → 確定
  await expect(rows(page).nth(1)).toContainText('SOPを登録');
  await expect(rows(page).nth(2)).toContainText('ギャップを確定');

  await page.getByLabel('開始日').fill(localDate(0));
  await page.getByLabel('終了日').fill(localDate(0));
  await page.getByLabel('操作者').selectOption(OPERATOR);
  await page.getByLabel('操作の種類').selectOption('ギャップを確定');
  await expect(rows(page).filter({ hasText: 'ギャップを確定' })).toHaveCount(1);
  await expect(rows(page).filter({ hasText: 'SOPを登録' })).toHaveCount(0);
});

test('TC-audit-trail-04 該当する記録がなければその旨が表示される', async ({ page }) => {
  await page.getByLabel('開始日').fill(localDate(-10));
  await page.getByLabel('終了日').fill(localDate(-5));
  await expect(page.getByText('該当する記録はありません。')).toBeVisible();
});

test('TC-audit-trail-05 期間を指定してレポートを出力できる', async ({ page }) => {
  await page.getByLabel('開始日').fill(localDate(-1));
  await page.getByLabel('終了日').fill(localDate(1));
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'レポートを出力' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toContain('audit-report');
  const text = readFileSync((await file.path())!, 'utf8');
  expect(text).toContain('監査証跡レポート');
  expect(text).toContain(localDate(-1));
  expect(text).toContain('ギャップを確定');
  expect(text.indexOf('SOPを登録')).toBeLessThan(text.indexOf('ギャップを確定'));
});

test('TC-audit-trail-06 期間の入力検証', async ({ page }) => {
  await page.getByRole('button', { name: 'レポートを出力' }).click();
  await expect(page.getByText('レポートには、開始日と終了日の指定が必要です。')).toBeVisible();

  await page.getByLabel('開始日').fill(localDate(1));
  await page.getByLabel('終了日').fill(localDate(-1));
  await expect(page.getByText('開始日は終了日以前にしてください。')).toBeVisible();
});

test('TC-audit-trail-07 AIの提案と人の判断が区別して表示される', async ({ page }) => {
  await rows(page).filter({ hasText: 'ギャップを確定' }).getByRole('button', { name: /詳細を見る/ }).click();
  const detail = page.getByRole('region', { name: '記録の詳細' });
  await expect(detail.getByRole('heading', { level: 3, name: 'AIの提案' })).toBeVisible();
  await expect(detail.getByRole('heading', { level: 3, name: '人の判断' })).toBeVisible();
  await expect(detail).toContainText('条項 7.3.9');
  await expect(detail).toContainText(`${OPERATOR}が`);
  await expect(detail).toContainText('確定');
});

test('TC-audit-trail-08 キーボードのみで操作できる', async ({ page }) => {
  // 日付欄のセグメント入力は言語設定に依存するため、値の設定には fill を使う。
  await page.getByLabel('開始日').fill(localDate(-1));
  await page.getByLabel('終了日').fill(localDate(1));
  await page.getByLabel('操作者').focus();
  await page.keyboard.type('Q');
  await expect(rows(page).filter({ hasText: 'ギャップを確定' })).toHaveCount(1);
  await rows(page).filter({ hasText: 'ギャップを確定' }).getByRole('button', { name: /詳細を見る/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: '記録の詳細' })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'レポートを出力' }).focus();
  await page.keyboard.press('Enter');
  await download;
});

test('TC-audit-trail-09 アクセシビリティ検査', async ({ page }) => {
  await rows(page).filter({ hasText: 'ギャップを確定' }).getByRole('button', { name: /詳細を見る/ }).click();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
});

