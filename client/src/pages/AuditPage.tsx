import { useId, useState } from 'react';
import { panel, td, th } from '../components/styles';
import { Button } from '../dads/Button';
import { ErrorText } from '../dads/ErrorText';
import { FormControlLabel, Label } from '../dads/FormControlLabel';
import { Input } from '../dads/Input';
import { Select } from '../dads/Select';
import { CURRENT_USER } from '../config';
import { useStore } from '../domain/store';
import type { AuditEntry } from '../domain/types';
import { formatDateTime, toDateString } from '../format';

const dateOf = (entry: AuditEntry) => toDateString(new Date(entry.at));

function buildReport(entries: AuditEntry[], from: string, to: string): string {
  const lines = [
    '監査証跡レポート',
    `期間：${from} 〜 ${to}`,
    `出力日時：${formatDateTime(new Date().toISOString())}`,
    `出力者：${CURRENT_USER}`,
    `件数：${entries.length}件（古い順）`,
    '',
  ];
  entries.forEach((e, i) => {
    lines.push(`[${i + 1}] ${formatDateTime(e.at)}｜${e.actor}｜${e.action}｜${e.target}｜${e.subject}`);
    lines.push(`    ${e.summary}`);
  });
  return lines.join('\n');
}

export function AuditPage() {
  const { audit } = useStore();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [actor, setActor] = useState('');
  const [target, setTarget] = useState('');
  const [action, setAction] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reportError, setReportError] = useState('');
  const ids = { from: useId(), to: useId(), actor: useId(), target: useId(), action: useId() };

  const rangeError = from && to && from > to ? '開始日は終了日以前にしてください。' : '';
  const unique = (pick: (e: AuditEntry) => string) => [...new Set(audit.map(pick))];
  const shown = audit.filter(
    (e) =>
      (!from || dateOf(e) >= from) &&
      (!to || dateOf(e) <= to) &&
      (!actor || e.actor === actor) &&
      (!target || e.target === target) &&
      (!action || e.action === action),
  );
  const selected = shown.find((e) => e.id === selectedId);

  const exportReport = () => {
    if (!from || !to) {
      setReportError('レポートには、開始日と終了日の指定が必要です。');
      return;
    }
    if (rangeError) {
      setReportError(rangeError);
      return;
    }
    setReportError('');
    const inRange = audit.filter((e) => dateOf(e) >= from && dateOf(e) <= to);
    const url = URL.createObjectURL(new Blob([buildReport(inRange, from, to)], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `audit-report_${from}_${to}.txt`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <>
      <div className='flex flex-col gap-2'>
        <h1 tabIndex={-1} className='text-std-32B-150 outline-none'>監査証跡</h1>
        <p>記録は改変できません。この画面に、記録の編集・削除の操作はありません。</p>
      </div>

      <section aria-labelledby='af-h' className='flex flex-col gap-4'>
        <h2 id='af-h' className='text-std-24B-150'>
          絞り込み
        </h2>
        <div className='flex flex-wrap items-start gap-6'>
          <FormControlLabel>
            <Label htmlFor={ids.from}>開始日</Label>
            <Input id={ids.from} type='date' value={from} onChange={(e) => setFrom(e.target.value)} isError={!!rangeError} />
          </FormControlLabel>
          <FormControlLabel>
            <Label htmlFor={ids.to}>終了日</Label>
            <Input id={ids.to} type='date' value={to} onChange={(e) => setTo(e.target.value)} isError={!!rangeError} />
          </FormControlLabel>
          <FormControlLabel>
            <Label htmlFor={ids.actor}>操作者</Label>
            <Select id={ids.actor} value={actor} onChange={(e) => setActor(e.target.value)}>
              <option value=''>すべて</option>
              {unique((e) => e.actor).map((v) => (
                <option key={v}>{v}</option>
              ))}
            </Select>
          </FormControlLabel>
          <FormControlLabel>
            <Label htmlFor={ids.target}>対象</Label>
            <Select id={ids.target} value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value=''>すべて</option>
              {unique((e) => e.target).map((v) => (
                <option key={v}>{v}</option>
              ))}
            </Select>
          </FormControlLabel>
          <FormControlLabel>
            <Label htmlFor={ids.action}>操作の種類</Label>
            <Select id={ids.action} value={action} onChange={(e) => setAction(e.target.value)}>
              <option value=''>すべて</option>
              {unique((e) => e.action).map((v) => (
                <option key={v}>{v}</option>
              ))}
            </Select>
          </FormControlLabel>
        </div>
        {rangeError && <ErrorText role='alert'>{rangeError}</ErrorText>}
        <div className='flex flex-col items-start gap-2'>
          <Button type='button' variant='outline' size='md' onClick={exportReport}>
            レポートを出力
          </Button>
          {reportError && <ErrorText role='alert'>{reportError}</ErrorText>}
        </div>
      </section>

      <section aria-labelledby='al-h' className='flex flex-col gap-4'>
        <h2 id='al-h' className='text-std-24B-150'>
          記録
        </h2>
        <p role='status'>該当：{shown.length}件（古い順）</p>
        {shown.length === 0 ? (
          <p>該当する記録はありません。</p>
        ) : (
          <div className='overflow-x-auto'>
            <table className='w-full min-w-[56rem] border-collapse'>
              <caption className='sr-only'>監査証跡の記録（古い順）</caption>
              <thead>
                <tr>
                  <th scope='col' className={th}>日時</th>
                  <th scope='col' className={th}>操作者</th>
                  <th scope='col' className={th}>操作の種類</th>
                  <th scope='col' className={th}>対象</th>
                  <th scope='col' className={th}>判定の主体</th>
                  <th scope='col' className={th}>詳細</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((e) => (
                  <tr key={e.id} className={e.id === selected?.id ? 'bg-blue-50' : undefined}>
                    <td className={td}>{formatDateTime(e.at)}</td>
                    <td className={td}>{e.actor}</td>
                    <td className={td}>{e.action}</td>
                    <td className={td}>{e.target}</td>
                    <td className={td}>{e.subject}</td>
                    <td className={td}>
                      <Button type='button' variant='outline' size='sm' onClick={() => setSelectedId(e.id)}>
                        詳細を見る<span className='sr-only'>（{formatDateTime(e.at)} {e.action}）</span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <section aria-labelledby='ad-h' className={panel}>
          <h2 id='ad-h' className='text-std-24B-150'>
            記録の詳細
          </h2>
          <div className='flex flex-col gap-1'>
            <p>日時：{formatDateTime(selected.at)}</p>
            <p>操作者：{selected.actor}</p>
            <p>操作の種類：{selected.action}</p>
            <p>対象：{selected.target}</p>
            <p>内容：{selected.summary}</p>
            <p>判定の主体：{selected.subject}</p>
          </div>
          {selected.aiProposal && (
            <div className='rounded-8 bg-solid-gray-50 p-4'>
              <h3 className='text-std-16B-170'>AIの提案</h3>
              <p className='mt-2 whitespace-pre-wrap'>{selected.aiProposal}</p>
            </div>
          )}
          {selected.humanDecision && (
            <div className='rounded-8 bg-solid-gray-50 p-4'>
              <h3 className='text-std-16B-170'>人の判断</h3>
              <p className='mt-2'>
                {selected.actor}が{formatDateTime(selected.at)}に判断：
              </p>
              <p className='whitespace-pre-wrap'>{selected.humanDecision}</p>
            </div>
          )}
        </section>
      )}
    </>
  );
}
