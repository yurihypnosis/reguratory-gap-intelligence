import { get, set } from 'idb-keyval';
import { CURRENT_USER } from '../config';
import { toDateString } from '../format';
import type { AuditEntry, Capa, Data, Sop } from './types';

// 保存先は利用者のブラウザ内（IndexedDB）。他の端末や他の利用者とは共有されない。
const SOPS_KEY = 'sops';
// 版1は登録時のファイル、版2以降は改訂版のファイル。
export const versionFileKey = (sopId: string, no: number) => (no === 1 ? `file:${sopId}` : `file:${sopId}:v${no}`);

const CAPAS_KEY = 'capas';
const AUDIT_KEY = 'audit';

// 版の導入前に保存されたSOPは、登録時のファイルを有効な版1として扱う。
const withVersions = (sop: Sop): Sop =>
  sop.versions
    ? sop
    : {
        ...sop,
        versions: [
          { no: 1, status: '有効', fileName: sop.fileName, note: '初版', registeredAt: sop.registeredAt, registeredBy: CURRENT_USER },
        ],
      };

export async function loadData(): Promise<Data> {
  try {
    const saved = (await get<Sop[]>(SOPS_KEY)) ?? [];
    // 分析中のまま画面が閉じられたものは、結果が得られていないので「失敗」にして再実行できるようにする。
    const sops = saved.map((sop) => withVersions(sop.status === '分析中' ? { ...sop, status: '失敗' as const } : sop));
    return { sops, capas: (await get<Capa[]>(CAPAS_KEY)) ?? [], audit: (await get<AuditEntry[]>(AUDIT_KEY)) ?? [] };
  } catch (error) {
    console.warn('保存済みのデータを読み込めませんでした', error);
    return { sops: [], capas: [], audit: [] };
  }
}

export async function saveData(data: Data): Promise<void> {
  try {
    await Promise.all([set(SOPS_KEY, data.sops), set(CAPAS_KEY, data.capas), set(AUDIT_KEY, data.audit)]);
  } catch (error) {
    console.warn('データを保存できませんでした', error);
  }
}

export async function saveFile(key: string, file: Blob): Promise<void> {
  await set(key, file);
}

export async function loadFile(key: string): Promise<Blob | undefined> {
  try {
    return await get<Blob>(key);
  } catch {
    return undefined;
  }
}

// 保存したファイルを、登録時のファイル名でダウンロードする。取り出せなければ false。
export async function downloadFile(key: string, fileName: string): Promise<boolean> {
  const blob = await loadFile(key);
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

// 全データと、登録したファイルを1つのJSONにして保存する（ファイルはbase64）。
export async function downloadBackup(data: Data): Promise<void> {
  const files: Record<string, { name: string; type: string; base64: string }> = {};
  for (const sop of data.sops) {
    for (const v of sop.versions) {
      const key = versionFileKey(sop.id, v.no);
      const blob = await loadFile(key);
      if (!blob) continue;
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let binary = '';
      bytes.forEach((b) => (binary += String.fromCharCode(b)));
      files[key] = { name: v.fileName, type: blob.type, base64: btoa(binary) };
    }
  }
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), ...data, files }, null, 2)], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = `rgi-backup_${toDateString(new Date())}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
