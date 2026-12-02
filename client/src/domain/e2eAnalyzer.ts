import { type Analyzer, toGaps, wait } from './analyzer';

// E2Eテスト専用。環境変数 VITE_E2E=1 のビルドでのみ使われ、本番ビルドには含まれない。
// ファイル名による切り替え:
//   "fail"  を含む → 1回目の分析は失敗し、再実行すると成功する
//   "nogap" を含む → ギャップが0件になる
export const e2eAnalyzer: Analyzer = async ({ fileName, attempt }) => {
  await wait(600);
  const name = fileName.toLowerCase();
  if (name.includes('fail') && attempt === 1) throw new Error('テスト用の分析失敗');
  if (name.includes('nogap')) return [];
  return toGaps();
};
