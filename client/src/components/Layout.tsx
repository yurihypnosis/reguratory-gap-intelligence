import type { ReactNode } from 'react';
import { Link } from '../dads/Link';

export function Layout({ children }: { children: ReactNode }) {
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
      <main className='mx-auto flex max-w-5xl flex-col gap-10 px-4 pb-16 pt-6 md:px-8'>{children}</main>
    </div>
  );
}
