import { useEffect, useState } from 'react';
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

  return (
    <StoreProvider>
      <Layout>{sopId ? <GapResultPage sopId={sopId} /> : <LibraryPage />}</Layout>
    </StoreProvider>
  );
}
