import { useCallback, useState } from 'react';

// 入力途中の内容を、このタブの sessionStorage に保存する。画面を移動・再読み込みしても残り、clear() で消える。
export function useDraft<T>(key: string, initial: T): [T, (value: T) => void, () => void] {
  const storageKey = `draft:${key}`;
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      return saved === null ? initial : (JSON.parse(saved) as T);
    } catch {
      return initial;
    }
  });
  const set = useCallback(
    (next: T) => {
      setValue(next);
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // 保存できなくても入力は続けられる
      }
    },
    [storageKey],
  );
  const clear = useCallback(() => {
    setValue(initial);
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      // 何もしない
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);
  return [value, set, clear];
}
