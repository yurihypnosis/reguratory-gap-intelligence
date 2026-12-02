import { useEffect, useRef, useState } from 'react';
import { Layout } from './components/Layout';
import { StoreProvider } from './domain/store';
import { GapResultPage } from './pages/GapResultPage';
import { LibraryPage } from './pages/LibraryPage';

// ハッシュで画面を切り替える最小のルーティング：#/ → S1、#/sop/<id> → S2
function useHashPath(): string {
  const [path, setPath] = useState(() => window.location.hash.slice(1) || '/');
  useEffect(() => {
    const onChange = () => setPath(window.location.hash.slice(1) || '/');
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return path;
}

export default function App() {
  const path = useHashPath();
  const sopId = path.match(/^\/sop\/(.+)$/)?.[1];

  // 画面遷移をスクリーンリーダー利用者にも伝える：タイトルを更新し、遷移後は見出しにフォーカスを移す。
  const prevPath = useRef(path);
  useEffect(() => {
    document.title = `${sopId ? 'ギャップ分析結果' : 'SOPライブラリ'}｜Regulatory Gap Intelligence`;
    if (prevPath.current !== path) document.querySelector('h1')?.focus();
    prevPath.current = path;
  }, [path, sopId]);

  return (
    <StoreProvider>
      <Layout>{sopId ? <GapResultPage sopId={sopId} /> : <LibraryPage />}</Layout>
    </StoreProvider>
  );
}
