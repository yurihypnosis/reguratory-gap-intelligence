import type { Gap } from './types';

// 分析器のインターフェース。AIを接続するときは、この型を満たす実装に差し替える。
export type Analyzer = (input: { fileName: string; standard: string; attempt: number }) => Promise<Gap[]>;

// デモ用の固定結果。AIは接続しておらず、ファイルの中身も読まない。
export const DEMO_GAPS: Omit<Gap, 'id' | 'decision'>[] = [
  {
    clause: '7.3.9',
    clauseTitle: '設計及び開発の変更の管理',
    requirement: '設計及び開発の変更を特定し、実施前にレビューし、承認すること。',
    sopLocation: '5.3 設計変更：変更は担当者が記録する。承認に関する記載なし。',
    description: '設計変更の記録手順はあるが、誰が承認するかが定められていません。',
  },
  {
    clause: '4.2.4',
    clauseTitle: '文書の管理',
    requirement: '文書の改訂状況と最新版を識別できるようにすること。',
    sopLocation: '3.2 文書番号：版番号の付け方の記載なし。',
    description: '版を識別する方法が定められていません。',
  },
  {
    clause: '7.3.10',
    clauseTitle: '設計及び開発ファイル',
    requirement: '設計及び開発の記録を含むファイルを維持すること。',
    sopLocation: '6.1 記録：保管場所の記載のみ。',
    description: '記録の保管期間と、含める内容が定められていません。',
  },
];

export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const toGaps = (): Gap[] => DEMO_GAPS.map((gap) => ({ ...gap, id: crypto.randomUUID() }));

export const demoAnalyzer: Analyzer = async () => {
  await wait(600);
  return toGaps();
};
