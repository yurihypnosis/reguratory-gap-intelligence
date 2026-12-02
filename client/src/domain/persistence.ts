import { get, set } from 'idb-keyval';
import type { Sop } from './types';

// 保存先は利用者のブラウザ内（IndexedDB）。他の端末や他の利用者とは共有されない。
const SOPS_KEY = 'sops';
const fileKey = (id: string) => `file:${id}`;

export async function loadSops(): Promise<Sop[]> {
  try {
    const saved = (await get<Sop[]>(SOPS_KEY)) ?? [];
    // 分析中のまま画面が閉じられたものは、結果が得られていないので「失敗」にして再実行できるようにする。
    return saved.map((sop) => (sop.status === '分析中' ? { ...sop, status: '失敗' as const } : sop));
  } catch (error) {
    console.warn('保存済みのSOPを読み込めませんでした', error);
    return [];
  }
}

export async function saveSops(sops: Sop[]): Promise<void> {
  try {
    await set(SOPS_KEY, sops);
  } catch (error) {
    console.warn('SOPを保存できませんでした', error);
  }
}

export async function saveFile(id: string, file: Blob): Promise<void> {
  await set(fileKey(id), file);
}

export async function loadFile(id: string): Promise<Blob | undefined> {
  try {
    return await get<Blob>(fileKey(id));
  } catch {
    return undefined;
  }
}

// 保存したファイルを、登録時のファイル名でダウンロードする。取り出せなければ false。
export async function downloadFile(id: string, fileName: string): Promise<boolean> {
  const blob = await loadFile(id);
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
