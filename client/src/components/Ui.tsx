import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../dads/Button';

type ConfirmOptions = { title: string; body: string };
type Ui = {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  notify: (message: string) => void;
  message: string;
};

const UiContext = createContext<Ui | null>(null);

// 確認ダイアログと完了メッセージ。ダイアログは <dialog> のモーダルで、フォーカスの閉じ込めと Esc での終了、閉じた後のフォーカス復帰はブラウザが行う。
export function UiProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  // 別の画面へ移ったら完了メッセージを消す
  useEffect(() => {
    const clear = () => setMessage('');
    window.addEventListener('hashchange', clear);
    return () => window.removeEventListener('hashchange', clear);
  }, []);

  useEffect(() => {
    if (pending && !dialogRef.current?.open) {
      dialogRef.current?.showModal();
      cancelRef.current?.focus();
    }
  }, [pending]);

  const confirm = useCallback(
    (options: ConfirmOptions) => new Promise<boolean>((resolve) => setPending({ ...options, resolve })),
    [],
  );
  const notify = useCallback((m: string) => setMessage(m), []);

  const close = (result: boolean) => {
    dialogRef.current?.close();
    pending?.resolve(result);
    setPending(null);
  };

  const value = useMemo(() => ({ confirm, notify, message }), [confirm, notify, message]);

  return (
    <UiContext.Provider value={value}>
      {children}
      <dialog
        ref={dialogRef}
        aria-labelledby='confirm-h'
        onCancel={(e) => {
          e.preventDefault();
          close(false);
        }}
        className='w-[min(32rem,calc(100%-2rem))] rounded-8 p-6 backdrop:bg-black/50 md:p-8'
      >
        {pending && (
          <div className='flex flex-col gap-6'>
            <h2 id='confirm-h' className='text-std-24B-150'>
              {pending.title}
            </h2>
            <p>{pending.body}</p>
            <div className='flex flex-wrap gap-4'>
              <Button type='button' variant='solid-fill' size='md' onClick={() => close(true)}>
                実行する
              </Button>
              <Button type='button' variant='outline' size='md' ref={cancelRef} onClick={() => close(false)}>
                キャンセル
              </Button>
            </div>
          </div>
        )}
      </dialog>
    </UiContext.Provider>
  );
}

export function useUi(): Ui {
  const ui = useContext(UiContext);
  if (!ui) throw new Error('UiProvider の内側で使用してください');
  return ui;
}

// 入力の不備の件数を示す。表示されたらフォーカスを移し、スクリーンリーダーにも伝える。
export function ErrorSummary({ count }: { count: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (count > 0) ref.current?.focus();
  }, [count]);
  if (count === 0) return null;
  return (
    <div
      ref={ref}
      role='alert'
      tabIndex={-1}
      className='rounded-8 border border-red-800 bg-red-50 px-4 py-3 font-bold text-red-1000 outline-none focus:outline focus:outline-4 focus:outline-black'
    >
      入力内容に{count}件の誤りがあります。
    </div>
  );
}
