import { expect, type Page } from '@playwright/test';

export const STANDARD = 'ISO 13485:2016';

export async function openLibrary(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'SOPライブラリ' })).toBeVisible();
}

export const rowOf = (page: Page, text: string) => page.getByRole('row').filter({ hasText: text });

export async function register(page: Page, input: { name?: string; no?: string; file?: string } = {}) {
  const { name = '設計管理手順書', no = 'SOP-001', file = 'sop.txt' } = input;
  await page.locator('input[type="file"]').setInputFiles({ name: file, mimeType: 'text/plain', buffer: Buffer.from('demo') });
  await page.getByLabel('SOP名').fill(name);
  await page.getByLabel('文書番号').fill(no);
  await page.getByRole('button', { name: '登録する' }).click();
  await expect(rowOf(page, no)).toBeVisible();
  return no;
}

// 登録 → 分析 → S2を開く
export async function analyzeAndOpen(page: Page, no = 'SOP-001') {
  await rowOf(page, no).getByRole('button', { name: 'このSOPを分析する' }).click();
  await page.getByLabel('対象規格').selectOption({ label: STANDARD });
  await page.getByRole('button', { name: '分析を実行' }).click();
  await rowOf(page, no).getByRole('link', { name: '結果を見る' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'ギャップ分析結果' })).toBeVisible();
}

export async function selectGap(page: Page, clause: string) {
  await page.getByRole('button', { name: `条項 ${clause}` }).click();
  await expect(page.getByRole('heading', { level: 2, name: `ギャップの詳細：条項 ${clause}` })).toBeVisible();
}

export async function confirmGap(page: Page, clause: string) {
  await selectGap(page, clause);
  await page.getByRole('button', { name: '確定する' }).click();
  await ok(page);
  await expect(page.getByText('判定：確定')).toBeVisible();
}

export async function openVersions(page: Page, no = 'SOP-001') {
  await rowOf(page, no).getByRole('link', { name: '版履歴' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'SOP詳細（版履歴・承認）' })).toBeVisible();
}

export async function registerRevision(page: Page, input: { file?: string; note?: string } = {}) {
  const { file = 'rev.txt', note = '改訂内容' } = input;
  await page.locator('input[type="file"]').setInputFiles({ name: file, mimeType: 'text/plain', buffer: Buffer.from('rev') });
  await page.getByLabel('改訂内容の説明').fill(note);
  await page.getByRole('button', { name: '改訂版を登録する' }).click();
}

export const versionRow = (page: Page, no: number) => page.getByRole('row').filter({ has: page.getByRole('button', { name: `版 ${no}`, exact: true }) });

export async function selectVersion(page: Page, no: number) {
  await page.getByRole('button', { name: `版 ${no}`, exact: true }).click();
  await expect(page.getByRole('heading', { level: 2, name: `版の詳細：版 ${no}` })).toBeVisible();
}

// 登録から承認まで（版 no を有効にする）
export async function approveRevision(page: Page, no: number, input: { file?: string; note?: string } = {}) {
  await registerRevision(page, input);
  await selectVersion(page, no);
  await page.getByRole('button', { name: '承認を依頼する' }).click();
  await page.getByRole('button', { name: '承認する' }).click();
  await ok(page);
  await expect(versionRow(page, no).getByText('有効', { exact: true })).toBeVisible();
}

export const localDate = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

// SOP登録 → 分析 → 条項 clause を確定 → CAPAを起票して S5 まで開く
export async function createCapa(page: Page, input: { clause?: string; title?: string; assignee?: string; due?: string; no?: string } = {}) {
  const { clause = '7.3.9', title = '設計変更の記録手順を整備する', assignee = '山田太郎', due = localDate(7) } = input;
  await selectGap(page, clause);
  await page.getByLabel('件名').fill(title);
  await page.getByLabel('担当者').fill(assignee);
  await page.getByLabel('期限').fill(due);
  await page.getByRole('button', { name: 'CAPAを起票' }).click();
  await expect(page.getByRole('link', { name: /^CAPA-\d+を開く$/ })).toBeVisible();
}

// 確認ダイアログ
export const dialog = (page: Page) => page.getByRole('dialog');
export async function ok(page: Page) {
  await dialog(page).getByRole('button', { name: '実行する' }).click();
  await expect(dialog(page)).toHaveCount(0);
}
