// テスト設計書: docs/TEST_mvp-gap-analysis.md
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { ok } from './helpers';

const STANDARD = 'ISO 13485:2016';
const CLAUSES = ['7.3.9', '4.2.4', '7.3.10'];

type SopInput = { name?: string; no?: string; file?: string };

async function register(page: Page, input: SopInput = {}) {
  const { name = '設計管理手順書', no = 'SOP-001', file = 'sop.txt' } = input;
  await page.locator('input[type="file"]').setInputFiles({
    name: file,
    mimeType: 'text/plain',
    buffer: Buffer.from('demo'),
  });
  await page.getByLabel('SOP名').fill(name);
  await page.getByLabel('文書番号').fill(no);
  await page.getByRole('button', { name: '登録する' }).click();
}

const rowOf = (page: Page, no: string) => page.getByRole('row').filter({ hasText: no });

async function analyze(page: Page, no: string) {
  await rowOf(page, no).getByRole('button', { name: 'このSOPを分析する' }).click();
  await page.getByLabel('対象規格').selectOption({ label: STANDARD });
  await page.getByRole('button', { name: '分析を実行' }).click();
}

async function registerAndAnalyze(page: Page, input: SopInput = {}) {
  await register(page, input);
  const no = input.no ?? 'SOP-001';
  await analyze(page, no);
  await expect(rowOf(page, no).getByText('分析済み', { exact: true })).toBeVisible();
  return no;
}

async function openResult(page: Page, no: string) {
  await rowOf(page, no).getByRole('link', { name: '結果を見る' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'ギャップ分析結果' })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'SOPライブラリ' })).toBeVisible();
});

test.describe('S1 SOPライブラリ', () => {
  test('TC-mvp-gap-analysis-01 SOPを登録すると「未分析」で一覧に表示される', async ({ page }) => {
    await register(page);
    const row = rowOf(page, 'SOP-001');
    await expect(row.getByText('設計管理手順書', { exact: true })).toBeVisible();
    await expect(row.getByText('未分析', { exact: true })).toBeVisible();
  });

  test('TC-mvp-gap-analysis-02 対応しない形式のファイルはエラーになる', async ({ page }) => {
    await register(page, { file: 'sop.exe' });
    await expect(page.getByText('許可されていないファイル形式です。')).toBeVisible();
    await expect(rowOf(page, 'SOP-001')).toHaveCount(0);
  });

  test('TC-mvp-gap-analysis-03 サイズ上限を超えるファイルはエラーになる', async ({ page }) => {
    await page.locator('input[type="file"]').setInputFiles({
      name: 'big.txt',
      mimeType: 'text/plain',
      buffer: Buffer.alloc(10 * 1024 * 1024 + 1),
    });
    await page.getByLabel('SOP名').fill('大きいSOP');
    await page.getByLabel('文書番号').fill('SOP-099');
    await page.getByRole('button', { name: '登録する' }).click();
    await expect(page.getByText('ファイルサイズが上限を超過しています。')).toBeVisible();
    await expect(rowOf(page, 'SOP-099')).toHaveCount(0);
  });

  test('TC-mvp-gap-analysis-04 文書番号が重複すると登録できない', async ({ page }) => {
    await register(page);
    await register(page, { name: '別のSOP' });
    await expect(page.getByText('この文書番号は既に登録されています。')).toBeVisible();
    await expect(page.getByRole('row').filter({ hasText: '別のSOP' })).toHaveCount(0);
  });

  test('TC-mvp-gap-analysis-19 全角・小文字でも文書番号の重複として扱う', async ({ page }) => {
    await register(page);
    await register(page, { name: '別のSOP', no: 'ｓｏｐ-001' });
    await expect(page.getByText('この文書番号は既に登録されています。')).toBeVisible();
    await expect(page.getByRole('row').filter({ hasText: '別のSOP' })).toHaveCount(0);
  });

  test('TC-mvp-gap-analysis-05 必須項目が未入力だと登録できない', async ({ page }) => {
    await page.getByRole('button', { name: '登録する' }).click();
    await expect(page.getByText('SOPファイルを選択してください。')).toBeVisible();
    await expect(page.getByText('SOP名を入力してください。')).toBeVisible();
    await expect(page.getByText('文書番号を入力してください。')).toBeVisible();
  });

  test('TC-mvp-gap-analysis-06 分析を実行すると「分析中」を経て「分析済み」になる', async ({ page }) => {
    await register(page);
    await analyze(page, 'SOP-001');
    const row = rowOf(page, 'SOP-001');
    await expect(row.getByText('分析中', { exact: true })).toBeVisible();
    await expect(row.getByText('分析済み', { exact: true })).toBeVisible();
  });

  test('TC-mvp-gap-analysis-07 対象規格を選ばないと分析できない', async ({ page }) => {
    await register(page);
    await rowOf(page, 'SOP-001').getByRole('button', { name: 'このSOPを分析する' }).click();
    await page.getByRole('button', { name: '分析を実行' }).click();
    await expect(page.getByText('対象規格を選択してください。')).toBeVisible();
    await expect(rowOf(page, 'SOP-001').getByText('未分析', { exact: true })).toBeVisible();
  });

  test('TC-mvp-gap-analysis-08 分析が失敗すると「失敗」になる', async ({ page }) => {
    await register(page, { file: 'fail.txt' });
    await analyze(page, 'SOP-001');
    const row = rowOf(page, 'SOP-001');
    await expect(row.getByText('失敗', { exact: true })).toBeVisible();
    await expect(row.getByRole('button', { name: '再実行' })).toBeVisible();
  });

  test('TC-mvp-gap-analysis-09 失敗したSOPを再実行すると「分析済み」になる', async ({ page }) => {
    await register(page, { file: 'fail.txt' });
    await analyze(page, 'SOP-001');
    const row = rowOf(page, 'SOP-001');
    await row.getByRole('button', { name: '再実行' }).click();
    await expect(row.getByText('分析済み', { exact: true })).toBeVisible();
  });
});

test.describe('S2 ギャップ分析結果', () => {
  test('TC-mvp-gap-analysis-10 ギャップを選ぶと根拠が表示される', async ({ page }) => {
    const no = await registerAndAnalyze(page);
    await openResult(page, no);
    await page.getByRole('button', { name: `条項 ${CLAUSES[1]}` }).click();
    await expect(
      page.getByRole('heading', { name: `ギャップの詳細：条項 ${CLAUSES[1]}` }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: '規格の要求内容' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'SOPの該当箇所' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'ギャップの内容' })).toBeVisible();
  });

  test('TC-mvp-gap-analysis-11 ギャップが0件のときはその旨が表示され、確認済みにできる', async ({ page }) => {
    const no = await registerAndAnalyze(page, { file: 'nogap.txt' });
    await openResult(page, no);
    await expect(page.getByText('ギャップは検出されませんでした')).toBeVisible();
    await page.getByRole('button', { name: '確認済みにする' }).click();
    await ok(page);
    await page.getByRole('link', { name: 'SOPライブラリ' }).first().click();
    await expect(rowOf(page, no).getByText('確認済み', { exact: true })).toBeVisible();
  });

  test('TC-mvp-gap-analysis-12 「確定」すると判定者と日時が表示される', async ({ page }) => {
    const no = await registerAndAnalyze(page);
    await openResult(page, no);
    await page.getByRole('button', { name: '確定する' }).click();
    await ok(page);
    await expect(page.getByText('未判定：2件')).toBeVisible();
    await expect(page.getByText('確定：1件')).toBeVisible();
    await expect(page.getByText(/判定者：.+/)).toBeVisible();
    await expect(page.getByText(/判定日時：\d{4}\/\d{2}\/\d{2}/)).toBeVisible();
  });

  test('TC-mvp-gap-analysis-13 理由なしの「却下」はエラーになる', async ({ page }) => {
    const no = await registerAndAnalyze(page);
    await openResult(page, no);
    await page.getByRole('button', { name: '却下する' }).click();
    await expect(page.getByText('却下の理由を入力してください。')).toBeVisible();
    await expect(page.getByText('未判定：3件')).toBeVisible();
  });

  test('TC-mvp-gap-analysis-14 理由を入力して「却下」できる', async ({ page }) => {
    const no = await registerAndAnalyze(page);
    await openResult(page, no);
    await page.getByLabel('却下する場合の理由').fill('別の手順書で規定済み');
    await page.getByRole('button', { name: '却下する' }).click();
    await ok(page);
    await expect(page.getByText('却下：1件')).toBeVisible();
    await expect(page.getByText('却下理由：別の手順書で規定済み')).toBeVisible();
  });

  test('TC-mvp-gap-analysis-15 全ギャップの採否が済むとSOPは「確認済み」になる', async ({ page }) => {
    const no = await registerAndAnalyze(page);
    await openResult(page, no);
    for (const clause of CLAUSES) {
      await page.getByRole('button', { name: `条項 ${clause}` }).click();
      await page.getByRole('button', { name: '確定する' }).click();
      await ok(page);
    }
    await expect(page.getByText('未判定：0件')).toBeVisible();
    await page.getByRole('link', { name: 'SOPライブラリ' }).first().click();
    await expect(rowOf(page, no).getByText('確認済み', { exact: true })).toBeVisible();
  });
});

test.describe('保存と取り出し', () => {
  test('TC-mvp-gap-analysis-21 再読み込みしても登録・分析・判定の内容が残る', async ({ page }) => {
    const no = await registerAndAnalyze(page);
    await openResult(page, no);
    await page.getByRole('button', { name: '確定する' }).click();
    await ok(page);
    await expect(page.getByText('確定：1件')).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'ギャップ分析結果' })).toBeVisible();
    await expect(page.getByText('確定：1件')).toBeVisible();

    await page.getByRole('link', { name: 'SOPライブラリ' }).first().click();
    await expect(rowOf(page, no).getByText('分析済み', { exact: true })).toBeVisible();
  });

  test('TC-mvp-gap-analysis-22 登録したSOPのファイルを一覧からダウンロードできる', async ({ page }) => {
    await page.locator('input[type="file"]').setInputFiles({
      name: 'my-sop.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('手順書の本文'),
    });
    await page.getByLabel('SOP名').fill('設計管理手順書');
    await page.getByLabel('文書番号').fill('SOP-001');
    await page.getByRole('button', { name: '登録する' }).click();
    await expect(rowOf(page, 'SOP-001')).toBeVisible();

    await page.reload();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      rowOf(page, 'SOP-001').getByRole('button', { name: 'ダウンロード' }).click(),
    ]);
    expect(download.suggestedFilename()).toBe('my-sop.txt');
    expect(readFileSync(await download.path(), 'utf8')).toBe('手順書の本文');
  });
});

test.describe('キーボード操作とアクセシビリティ', () => {
  test('TC-mvp-gap-analysis-16 S1をキーボードのみで操作できる', async ({ page }) => {
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'ファイルを選択' }).focus();
    await page.keyboard.press('Enter');
    await (await chooser).setFiles({ name: 'sop.txt', mimeType: 'text/plain', buffer: Buffer.from('demo') });

    await page.getByLabel('SOP名').focus();
    await page.keyboard.type('設計管理手順書');
    await page.keyboard.press('Tab');
    await page.keyboard.type('SOP-001');
    await page.getByRole('button', { name: '登録する' }).focus();
    await page.keyboard.press('Enter');

    await rowOf(page, 'SOP-001').getByRole('button', { name: 'このSOPを分析する' }).focus();
    await page.keyboard.press('Enter');
    await page.getByLabel('対象規格').focus();
    await page.keyboard.type('I'); // 先頭文字の入力で選択（矢印キーはOSによりリストを開くだけになる）
    await page.getByRole('button', { name: '分析を実行' }).focus();
    await page.keyboard.press('Enter');
    await expect(rowOf(page, 'SOP-001').getByText('分析済み', { exact: true })).toBeVisible();

    await rowOf(page, 'SOP-001').getByRole('link', { name: '結果を見る' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1, name: 'ギャップ分析結果' })).toBeVisible();
  });

  test('TC-mvp-gap-analysis-17 S2をキーボードのみで操作できる', async ({ page }) => {
    const no = await registerAndAnalyze(page);
    await openResult(page, no);

    await page.getByRole('button', { name: `条項 ${CLAUSES[1]}` }).focus();
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('heading', { name: `ギャップの詳細：条項 ${CLAUSES[1]}` }),
    ).toBeVisible();
    await page.getByRole('button', { name: '確定する' }).focus();
    await page.keyboard.press('Enter');
    await ok(page);
    await expect(page.getByText('確定：1件')).toBeVisible();

    await page.getByRole('button', { name: `条項 ${CLAUSES[0]}` }).focus();
    await page.keyboard.press('Enter');
    await page.getByLabel('却下する場合の理由').focus();
    await page.keyboard.type('対象外の工程');
    await page.getByRole('button', { name: '却下する' }).focus();
    await page.keyboard.press('Enter');
    await ok(page);
    await expect(page.getByText('却下：1件')).toBeVisible();
  });

  test('TC-mvp-gap-analysis-20 画面を移動するとタイトルが変わり、見出しにフォーカスが移る', async ({ page }) => {
    await expect(page).toHaveTitle(/^SOPライブラリ/);
    const no = await registerAndAnalyze(page);
    await openResult(page, no);
    await expect(page).toHaveTitle(/^ギャップ分析結果/);
    await expect(page.getByRole('heading', { level: 1, name: 'ギャップ分析結果' })).toBeFocused();
    await page.getByRole('link', { name: 'SOPライブラリ' }).first().click();
    await expect(page).toHaveTitle(/^SOPライブラリ/);
    await expect(page.getByRole('heading', { level: 1, name: 'SOPライブラリ' })).toBeFocused();
  });

  for (const screen of ['S1', 'S2'] as const) {
    test(`TC-mvp-gap-analysis-18 ${screen}に重大なアクセシビリティ違反がない`, async ({ page }) => {
      if (screen === 'S2') {
        const no = await registerAndAnalyze(page);
        await openResult(page, no);
      } else {
        await register(page);
      }
      const { violations } = await new AxeBuilder({ page }).analyze();
      const serious = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
      expect(serious.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
});
