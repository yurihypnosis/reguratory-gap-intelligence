import type { ReactNode } from 'react';
import { Button } from '../dads/Button';
import { Link } from '../dads/Link';
import { downloadBackup } from '../domain/persistence';
import { useStore } from '../domain/store';
import { useUi } from './Ui';

export function Layout({ children }: { children: ReactNode }) {
  const { sops, capas, audit } = useStore();
  const { message } = useUi();
  return (
    <div className='min-h-screen bg-white'>
      <header className='border-b border-solid-gray-420'>
        <div className='mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-8'>
          <p className='text-std-20B-150'>Regulatory Gap Intelligence</p>
          <nav aria-label='メインメニュー'>
            <ul className='m-0 flex list-none gap-6 p-0'>
              <li>
                <Link href='#/'>SOPライブラリ</Link>
              </li>
              <li>
                <Link href='#/capa'>CAPA</Link>
              </li>
              <li>
                <Link href='#/audit'>監査証跡</Link>
              </li>
            </ul>
          </nav>
        </div>
      </header>
      <div className='border-b border-solid-gray-420 bg-solid-gray-50'>
        <div className='mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 md:px-8'>
          <p>デモ版：データは、このブラウザの中にだけ保存されます。履歴の消去や別のブラウザでは見えません。</p>
          <Button type='button' variant='outline' size='sm' onClick={() => downloadBackup({ sops, capas, audit })}>
            データを書き出す
          </Button>
        </div>
      </div>
      <main className='mx-auto flex max-w-5xl flex-col gap-10 px-4 pb-16 pt-6 md:px-8'>
        <div role='status' className='empty:hidden'>
          {message && <p className='rounded-8 border border-green-800 bg-green-50 px-4 py-3'>{message}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}
