import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Layout } from './components/Layout';
import { UiProvider } from './components/Ui';
import { StoreProvider } from './domain/store';
import { AuditPage } from './pages/AuditPage';
import { CapaDetailPage } from './pages/CapaDetailPage';
import { CapaListPage } from './pages/CapaListPage';
import { GapResultPage } from './pages/GapResultPage';
import { LibraryPage } from './pages/LibraryPage';
import { VersionsPage } from './pages/VersionsPage';

// ハッシュで画面を切り替える最小のルーティング
// #/ → S1、#/sop/<id> → S2、#/sop/<id>/versions → S3、#/capa → S4、#/capa/<id> → S5、#/audit → S6
function useHashPath(): string {
  const [path, setPath] = useState(() => window.location.hash.slice(1) || '/');
  useEffect(() => {
    const onChange = () => setPath(window.location.hash.slice(1) || '/');
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return path;
}

function matchRoute(path: string): { title: string; element: ReactNode } {
  let m: RegExpMatchArray | null;
  if ((m = path.match(/^\/sop\/([^/]+)\/versions$/))) return { title: 'SOP詳細（版履歴・承認）', element: <VersionsPage sopId={m[1]} /> };
  if ((m = path.match(/^\/sop\/([^/]+)$/))) return { title: 'ギャップ分析結果', element: <GapResultPage sopId={m[1]} /> };
  if ((m = path.match(/^\/capa\/([^/]+)$/))) return { title: 'CAPA詳細', element: <CapaDetailPage capaId={m[1]} /> };
  if (path === '/capa') return { title: 'CAPA一覧', element: <CapaListPage /> };
  if (path === '/audit') return { title: '監査証跡', element: <AuditPage /> };
  return { title: 'SOPライブラリ', element: <LibraryPage /> };
}

export default function App() {
  const path = useHashPath();
  const route = matchRoute(path);

  // 画面遷移をスクリーンリーダー利用者にも伝える：タイトルを更新し、遷移後は見出しにフォーカスを移す。
  const prevPath = useRef(path);
  useEffect(() => {
    document.title = `${route.title}｜Regulatory Gap Intelligence`;
    if (prevPath.current !== path) document.querySelector('h1')?.focus();
    prevPath.current = path;
  }, [path, route.title]);

  return (
    <StoreProvider>
      <UiProvider>
        <Layout>{route.element}</Layout>
      </UiProvider>
    </StoreProvider>
  );
}
