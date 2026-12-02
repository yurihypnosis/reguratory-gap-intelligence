import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CURRENT_USER } from '../config';
import { analyzer } from './analyzerProvider';
import { loadSops, saveFile, saveSops } from './persistence';
import type { Decision, Sop } from './types';

// 全角・半角、大文字・小文字、前後の空白の違いは同じ番号として扱う
const normalizeDocumentNo = (value: string) => value.normalize('NFKC').trim().toLowerCase();

type Store = {
  sops: Sop[];
  isDuplicate: (documentNo: string) => boolean;
  registerSop: (input: { name: string; documentNo: string; file: File }) => Promise<void>;
  startAnalysis: (id: string, standard: string) => void;
  decideGap: (sopId: string, gapId: string, decision: Pick<Decision, 'kind' | 'reason'>) => void;
  confirmSop: (id: string) => void;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [sops, setSops] = useState<Sop[]>([]);
  const [loaded, setLoaded] = useState(false);
  // 最新のSOP一覧の正本。保存してから画面に反映するので、画面に見えている内容は保存済みである。
  const sopsRef = useRef<Sop[]>([]);

  useEffect(() => {
    let alive = true;
    loadSops().then((saved) => {
      if (!alive) return;
      sopsRef.current = saved;
      setSops(saved);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const mutate = useCallback(async (change: (prev: Sop[]) => Sop[]) => {
    sopsRef.current = change(sopsRef.current);
    await saveSops(sopsRef.current);
    setSops(sopsRef.current);
  }, []);

  const update = useCallback(
    (id: string, patch: Partial<Sop>) => mutate((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s))),
    [mutate],
  );

  const store = useMemo<Store>(
    () => ({
      sops,
      isDuplicate: (documentNo) =>
        sopsRef.current.some((s) => normalizeDocumentNo(s.documentNo) === normalizeDocumentNo(documentNo)),
      registerSop: async ({ name, documentNo, file }) => {
        const sop: Sop = {
          id: crypto.randomUUID(),
          name,
          documentNo,
          fileName: file.name,
          registeredAt: new Date().toISOString(),
          status: '未分析',
          attempts: 0,
          gaps: [],
        };
        await saveFile(sop.id, file);
        await mutate((prev) => [...prev, sop]);
      },
      startAnalysis: (id, standard) => {
        const sop = sopsRef.current.find((s) => s.id === id);
        if (!sop) return;
        const attempt = sop.attempts + 1;
        void update(id, { status: '分析中', standard, attempts: attempt });
        analyzer({ fileName: sop.fileName, standard, attempt })
          .then((gaps) => update(id, { status: '分析済み', gaps, analyzedAt: new Date().toISOString() }))
          .catch(() => update(id, { status: '失敗' }));
      },
      decideGap: (sopId, gapId, decision) => {
        void mutate((prev) =>
          prev.map((s) => {
            if (s.id !== sopId) return s;
            const gaps = s.gaps.map((g) =>
              g.id === gapId
                ? { ...g, decision: { ...decision, by: CURRENT_USER, at: new Date().toISOString() } }
                : g,
            );
            const allDecided = gaps.every((g) => g.decision);
            return { ...s, gaps, status: allDecided ? '確認済み' : s.status };
          }),
        );
      },
      confirmSop: (id) => void update(id, { status: '確認済み' }),
    }),
    [sops, mutate, update],
  );

  if (!loaded) return <p role='status'>読み込み中…</p>;
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('StoreProvider の内側で使用してください');
  return store;
}
