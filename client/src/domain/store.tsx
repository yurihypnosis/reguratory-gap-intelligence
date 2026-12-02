import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CURRENT_USER } from '../config';
import { analyzer } from './analyzerProvider';
import { loadData, saveData, saveFile, versionFileKey } from './persistence';
import type { AuditEntry, Capa, CapaStatus, Data, Decision, Sop, SopVersion } from './types';

// 全角・半角、大文字・小文字、前後の空白の違いは同じ番号として扱う
const normalizeDocumentNo = (value: string) => value.normalize('NFKC').trim().toLowerCase();

export const sopLabel = (sop: Sop) => `${sop.name}（${sop.documentNo}）`;

// AIの案は、この段階では固定の文面。実際のAIに差し替えるまでのデモ。
export const demoCauseProposal = (clause: string, description: string) => [
  `なぜ、条項 ${clause} の要求を満たしていないのか：${description}`,
  'なぜ、その記載がないのか：規格の要求事項をSOPへ反映する手順が定められていないため',
  'なぜ、反映する手順がないのか：規格改訂や監査指摘をSOPに織り込む責任者が決まっていないため',
  'なぜ、責任者が決まっていないのか：SOPの定期的な規格照合が運用に組み込まれていないため',
  'なぜ、運用に組み込まれていないのか：規格との照合を行う仕組みと時間が確保されていないため',
];

type Store = {
  sops: Sop[];
  capas: Capa[];
  audit: AuditEntry[];
  isDuplicate: (documentNo: string) => boolean;
  registerSop: (input: { name: string; documentNo: string; file: File }) => Promise<void>;
  startAnalysis: (id: string, standard: string) => void;
  decideGap: (sopId: string, gapId: string, decision: Pick<Decision, 'kind' | 'reason'>) => void;
  confirmSop: (id: string) => void;
  registerRevision: (sopId: string, input: { file: File; note: string }) => Promise<void>;
  requestApproval: (sopId: string, no: number) => void;
  approveVersion: (sopId: string, no: number) => void;
  rejectVersion: (sopId: string, no: number, reason: string) => void;
  createCapa: (input: { sopId: string; gapId: string; title: string; assignee: string; due: string }) => string | undefined;
  proposeCause: (capaId: string) => string[];
  adoptCause: (capaId: string, whys: string[], aiProposal?: string[]) => void;
  advanceCapa: (capaId: string, to: Exclude<CapaStatus, '起票済み'>, input: { action: string; completion?: string }) => void;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>({ sops: [], capas: [], audit: [] });
  const [loaded, setLoaded] = useState(false);
  // 最新のデータの正本。保存してから画面に反映するので、画面に見えている内容は保存済みである。
  const ref = useRef<Data>(data);

  useEffect(() => {
    let alive = true;
    loadData().then((saved) => {
      if (!alive) return;
      ref.current = saved;
      setData(saved);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const mutate = useCallback(async (change: (prev: Data) => Data) => {
    ref.current = change(ref.current);
    await saveData(ref.current);
    setData(ref.current);
  }, []);

  // 監査証跡は追加のみ。編集・削除の関数は存在しない。
  const withAudit = (
    prev: Data,
    entry: Omit<AuditEntry, 'id' | 'at' | 'actor' | 'subject'> & { subject?: AuditEntry['subject'] },
  ): Data => ({
    ...prev,
    audit: [
      ...prev.audit,
      { subject: '人の判断', ...entry, id: crypto.randomUUID(), at: new Date().toISOString(), actor: CURRENT_USER },
    ],
  });

  const patchSop = (prev: Data, id: string, patch: Partial<Sop>): Data => ({
    ...prev,
    sops: prev.sops.map((s) => (s.id === id ? { ...s, ...patch } : s)),
  });

  const patchVersion = (sop: Sop, no: number, patch: Partial<SopVersion>) =>
    sop.versions.map((v) => (v.no === no ? { ...v, ...patch } : v));

  const patchCapa = (prev: Data, id: string, patch: Partial<Capa>): Data => ({
    ...prev,
    capas: prev.capas.map((c) => (c.id === id ? { ...c, ...patch } : c)),
  });

  const store = useMemo<Store>(() => {
    const sopOf = (id: string) => ref.current.sops.find((s) => s.id === id);
    const capaOf = (id: string) => ref.current.capas.find((c) => c.id === id);
    const capaLabel = (c: Capa) => `${c.no} ${c.title}`;

    return {
      ...data,
      isDuplicate: (documentNo) =>
        ref.current.sops.some((s) => normalizeDocumentNo(s.documentNo) === normalizeDocumentNo(documentNo)),
      registerSop: async ({ name, documentNo, file }) => {
        const now = new Date().toISOString();
        const sop: Sop = {
          id: crypto.randomUUID(),
          name,
          documentNo,
          fileName: file.name,
          registeredAt: now,
          status: '未分析',
          attempts: 0,
          gaps: [],
          versions: [{ no: 1, status: '有効', fileName: file.name, note: '初版', registeredAt: now, registeredBy: CURRENT_USER }],
        };
        await saveFile(versionFileKey(sop.id, 1), file);
        await mutate((prev) =>
          withAudit({ ...prev, sops: [...prev.sops, sop] }, { action: 'SOPを登録', target: sopLabel(sop), summary: `ファイル ${file.name} を登録` }),
        );
      },
      startAnalysis: (id, standard) => {
        const sop = sopOf(id);
        if (!sop) return;
        const attempt = sop.attempts + 1;
        void mutate((prev) => patchSop(prev, id, { status: '分析中', standard, attempts: attempt }));
        analyzer({ fileName: sop.fileName, standard, attempt })
          .then((gaps) => mutate((prev) => patchSop(prev, id, { status: '分析済み', gaps, analyzedAt: new Date().toISOString() })))
          .catch(() => mutate((prev) => patchSop(prev, id, { status: '失敗' })));
      },
      decideGap: (sopId, gapId, decision) => {
        void mutate((prev) => {
          const sop = prev.sops.find((s) => s.id === sopId);
          const gap = sop?.gaps.find((g) => g.id === gapId);
          if (!sop || !gap) return prev;
          const gaps = sop.gaps.map((g) =>
            g.id === gapId ? { ...g, decision: { ...decision, by: CURRENT_USER, at: new Date().toISOString() } } : g,
          );
          const allDecided = gaps.every((g) => g.decision);
          const next = patchSop(prev, sopId, { gaps, status: allDecided ? '確認済み' : sop.status });
          return withAudit(next, {
            action: `ギャップを${decision.kind}`,
            target: sopLabel(sop),
            summary: `条項 ${gap.clause}：${decision.kind}${decision.reason ? `（理由：${decision.reason}）` : ''}`,
            aiProposal: `条項 ${gap.clause}（${gap.clauseTitle}）：${gap.description}`,
            humanDecision: `${decision.kind}${decision.reason ? `（理由：${decision.reason}）` : ''}`,
          });
        });
      },
      confirmSop: (id) => {
        void mutate((prev) => {
          const sop = prev.sops.find((s) => s.id === id);
          if (!sop) return prev;
          return withAudit(patchSop(prev, id, { status: '確認済み' }), {
            action: 'SOPを確認済みに',
            target: sopLabel(sop),
            summary: 'ギャップが検出されなかった分析結果を確認済みにした',
          });
        });
      },
      registerRevision: async (sopId, { file, note }) => {
        const sop = sopOf(sopId);
        if (!sop) return;
        const no = Math.max(...sop.versions.map((v) => v.no)) + 1;
        await saveFile(versionFileKey(sopId, no), file);
        await mutate((prev) => {
          const version: SopVersion = {
            no,
            status: '下書き',
            fileName: file.name,
            note,
            registeredAt: new Date().toISOString(),
            registeredBy: CURRENT_USER,
          };
          return withAudit(patchSop(prev, sopId, { versions: [...sop.versions, version] }), {
            action: '改訂版を登録',
            target: sopLabel(sop),
            summary: `版 ${no} を下書きで登録：${note}`,
          });
        });
      },
      requestApproval: (sopId, no) => {
        const sop = sopOf(sopId);
        if (!sop) return;
        void mutate((prev) =>
          withAudit(patchSop(prev, sopId, { versions: patchVersion(sop, no, { status: '承認待ち' }) }), {
            action: '承認を依頼',
            target: sopLabel(sop),
            summary: `版 ${no} の承認を依頼`,
          }),
        );
      },
      approveVersion: (sopId, no) => {
        const sop = sopOf(sopId);
        if (!sop) return;
        const versions = sop.versions.map((v) =>
          v.no === no
            ? { ...v, status: '有効' as const, approvedBy: CURRENT_USER, approvedAt: new Date().toISOString() }
            : v.status === '有効'
              ? { ...v, status: '旧版' as const }
              : v,
        );
        void mutate((prev) =>
          withAudit(patchSop(prev, sopId, { versions }), { action: '版を承認', target: sopLabel(sop), summary: `版 ${no} を承認し、有効にした` }),
        );
      },
      rejectVersion: (sopId, no, reason) => {
        const sop = sopOf(sopId);
        if (!sop) return;
        void mutate((prev) =>
          withAudit(patchSop(prev, sopId, { versions: patchVersion(sop, no, { status: '差戻し', rejectReason: reason }) }), {
            action: '版を差戻し',
            target: sopLabel(sop),
            summary: `版 ${no} を差戻し（理由：${reason}）`,
          }),
        );
      },
      createCapa: ({ sopId, gapId, title, assignee, due }) => {
        const sop = sopOf(sopId);
        const gap = sop?.gaps.find((g) => g.id === gapId);
        if (!sop || !gap || gap.decision?.kind !== '確定') return undefined;
        if (ref.current.capas.some((c) => c.source.gapId === gapId)) return undefined;
        const capa: Capa = {
          id: crypto.randomUUID(),
          no: `CAPA-${String(ref.current.capas.length + 1).padStart(3, '0')}`,
          title,
          assignee,
          due,
          status: '起票済み',
          createdAt: new Date().toISOString(),
          createdBy: CURRENT_USER,
          source: { sopId, sopName: sop.name, documentNo: sop.documentNo, gapId, clause: gap.clause, description: gap.description },
          whys: [],
          action: '',
          completion: '',
        };
        void mutate((prev) =>
          withAudit({ ...prev, capas: [...prev.capas, capa] }, {
            action: 'CAPAを起票',
            target: capaLabel(capa),
            summary: `${sopLabel(sop)} 条項 ${gap.clause} から起票（担当者：${assignee}、期限：${due}）`,
          }),
        );
        return capa.id;
      },
      proposeCause: (capaId) => {
        const capa = capaOf(capaId);
        if (!capa) return [];
        const whys = demoCauseProposal(capa.source.clause, capa.source.description);
        void mutate((prev) =>
          withAudit(prev, {
            action: 'AIが原因の案を提示',
            target: capaLabel(capa),
            summary: '原因分析（なぜの連鎖）の案を提示。採用されるまで記録されない',
            subject: 'AIの提案',
            aiProposal: whys.join('\n'),
          }),
        );
        return whys;
      },
      adoptCause: (capaId, whys, aiProposal) => {
        const capa = capaOf(capaId);
        if (!capa) return;
        void mutate((prev) =>
          withAudit(patchCapa(prev, capaId, { whys, causeAdoptedBy: CURRENT_USER, causeAdoptedAt: new Date().toISOString() }), {
            action: '原因分析を採用',
            target: capaLabel(capa),
            summary: aiProposal ? 'AIの案を編集して原因分析として採用' : '手入力の原因分析を採用',
            aiProposal: aiProposal?.join('\n'),
            humanDecision: whys.join('\n'),
          }),
        );
      },
      advanceCapa: (capaId, to, { action, completion }) => {
        const capa = capaOf(capaId);
        if (!capa) return;
        const patch: Partial<Capa> = { status: to, action, ...(completion !== undefined && { completion }) };
        if (to === '完了') Object.assign(patch, { completedAt: new Date().toISOString(), completedBy: CURRENT_USER });
        void mutate((prev) =>
          withAudit(patchCapa(prev, capaId, patch), {
            action: 'CAPAの状態を変更',
            target: capaLabel(capa),
            summary: `${capa.status} → ${to}`,
          }),
        );
      },
    };
  }, [data, mutate]);

  if (!loaded) return <p role='status'>読み込み中…</p>;
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('StoreProvider の内側で使用してください');
  return store;
}
