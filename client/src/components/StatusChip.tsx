import { ChipLabel } from '../dads/ChipLabel';
import type { ChipLabelColor, ChipLabelVariant } from '../dads/ChipLabel/ChipLabel';

const STYLES: Record<string, { variant: ChipLabelVariant; color: ChipLabelColor }> = {
  未分析: { variant: 'outlined', color: 'gray' },
  分析中: { variant: 'outlined', color: 'blue' },
  分析済み: { variant: 'filled-2', color: 'blue' },
  確認済み: { variant: 'filled-1', color: 'green' },
  失敗: { variant: 'filled-1', color: 'red' },
  未判定: { variant: 'outlined', color: 'gray' },
  確定: { variant: 'filled-1', color: 'green' },
  却下: { variant: 'filled-1', color: 'gray' },
  下書き: { variant: 'outlined', color: 'gray' },
  承認待ち: { variant: 'filled-2', color: 'yellow' },
  有効: { variant: 'filled-1', color: 'green' },
  差戻し: { variant: 'filled-1', color: 'red' },
  旧版: { variant: 'outlined', color: 'gray' },
  起票済み: { variant: 'outlined', color: 'blue' },
  対応中: { variant: 'filled-2', color: 'blue' },
  完了: { variant: 'filled-1', color: 'green' },
  期限超過: { variant: 'filled-1', color: 'red' },
};

// 状態は色だけでなく文字でも示す。
export function StatusChip({ status }: { status: string }) {
  const style = STYLES[status] ?? STYLES['未分析'];
  return (
    <ChipLabel className='whitespace-nowrap' {...style}>
      {status}
    </ChipLabel>
  );
}
