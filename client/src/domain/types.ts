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

export type VersionStatus = '下書き' | '承認待ち' | '有効' | '差戻し' | '旧版';

export type SopVersion = {
  no: number;
  status: VersionStatus;
  fileName: string;
  note: string;
  registeredAt: string;
  registeredBy: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectReason?: string;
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
  versions: SopVersion[];
};

export type CapaStatus = '起票済み' | '対応中' | '完了';

export type Capa = {
  id: string;
  no: string;
  title: string;
  assignee: string;
  due: string; // YYYY-MM-DD
  status: CapaStatus;
  createdAt: string;
  createdBy: string;
  source: { sopId: string; sopName: string; documentNo: string; gapId: string; clause: string; description: string };
  whys: string[];
  causeAdoptedBy?: string;
  causeAdoptedAt?: string;
  action: string;
  completion: string;
  completedAt?: string;
  completedBy?: string;
};

export type AuditEntry = {
  id: string;
  at: string;
  actor: string;
  action: string;
  target: string;
  summary: string;
  subject: '人の判断' | 'AIの提案';
  aiProposal?: string;
  humanDecision?: string;
};

export type Data = { sops: Sop[]; capas: Capa[]; audit: AuditEntry[] };
