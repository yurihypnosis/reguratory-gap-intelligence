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
