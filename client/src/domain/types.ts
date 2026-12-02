export type SopStatus = '未分析' | '分析中' | '分析済み' | '確認済み' | '失敗';

export type Decision = {
  kind: '確定' | '却下';
  reason?: string;
  by: string;
  at: string;
};

export type Gap = {
  id: string;
  clause: string;
  clauseTitle: string;
  requirement: string;
  sopLocation: string;
  description: string;
  decision?: Decision;
};

export type Sop = {
  id: string;
  name: string;
  documentNo: string;
  fileName: string;
  registeredAt: string;
  status: SopStatus;
  attempts: number;
  standard?: string;
  analyzedAt?: string;
  gaps: Gap[];
};
