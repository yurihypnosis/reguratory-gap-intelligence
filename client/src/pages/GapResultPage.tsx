import { type FormEvent, useId, useState } from 'react';
import { StatusChip } from '../components/StatusChip';
import { ErrorSummary, useUi } from '../components/Ui';
import { Button } from '../dads/Button';
import { BreadcrumbItem, BreadcrumbLink, BreadcrumbList, Breadcrumbs, BreadcrumbsLabel } from '../dads/Breadcrumbs';
import { ErrorText } from '../dads/ErrorText';
import { FormControlLabel, Label } from '../dads/FormControlLabel';
import { Link } from '../dads/Link';
import { Input } from '../dads/Input';
import { Textarea } from '../dads/Textarea';
import { useStore } from '../domain/store';
import type { Gap } from '../domain/types';
import { formatDateTime, today } from '../format';
import { useDraft } from '../useDraft';

const th = 'bg-solid-gray-50 border-b-2 border-solid-gray-536 px-4 py-3 text-left text-std-16B-170';
const td = 'border-b border-solid-gray-420 px-4 py-4 align-middle';

const statusOf = (gap: Gap) => gap.decision?.kind ?? '未判定';

export function GapResultPage({ sopId }: { sopId: string }) {
  const { sops, decideGap, confirmSop } = useStore();
  const { confirm, notify } = useUi();
  const sop = sops.find((s) => s.id === sopId);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (!sop) {
    return (
      <>
        <h1 tabIndex={-1} className='text-std-32B-150 outline-none'>ギャップ分析結果</h1>
        <p>該当するSOPが見つかりません。</p>
        <Link href='#/'>SOPライブラリへ戻る</Link>
      </>
    );
  }

  const decide = async (gap: Gap, d: { kind: '確定' | '却下'; reason?: string }): Promise<boolean> => {
    const ok = await confirm({
      title: `条項 ${gap.clause} のギャップを${d.kind}しますか？`,
      body: `${d.kind}した内容は、この画面から取り消せません。${d.reason ? `（理由：${d.reason}）` : ''}判定者と日時が記録されます。`,
    });
    if (!ok) return false;
    decideGap(sop.id, gap.id, d);
    notify(`ギャップ（条項 ${gap.clause}）を${d.kind}しました。`);
    return true;
  };
  const confirmNoGap = async () => {
    const ok = await confirm({
      title: 'このSOPを確認済みにしますか？',
      body: 'ギャップが検出されなかった分析結果を確認済みにします。取り消せません。',
    });
    if (!ok) return;
    confirmSop(sop.id);
    notify('SOPを確認済みにしました。');
  };

  const hasResult = sop.status === '分析済み' || sop.status === '確認済み';
  const count = (kind: string) => sop.gaps.filter((g) => statusOf(g) === kind).length;
  const selected = sop.gaps.find((g) => g.id === selectedId) ?? sop.gaps[0];

  return (
    <>
      <div className='flex flex-col gap-2'>
        <Breadcrumbs>
          <BreadcrumbsLabel className='sr-only'>現在位置</BreadcrumbsLabel>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href='#/'>SOPライブラリ</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbItem isCurrent>ギャップ分析結果</BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumbs>
        <h1 tabIndex={-1} className='text-std-32B-150 outline-none'>ギャップ分析結果</h1>
        <dl className='m-0 flex flex-wrap gap-x-8 gap-y-1'>
          <div className='flex gap-2'>
            <dt className='text-solid-gray-600'>SOP</dt>
            <dd className='m-0 font-bold'>
              {sop.name}（{sop.documentNo}）
            </dd>
          </div>
          {sop.standard && (
            <div className='flex gap-2'>
              <dt className='text-solid-gray-600'>対象規格</dt>
              <dd className='m-0 font-bold'>{sop.standard}</dd>
            </div>
          )}
          {sop.analyzedAt && (
            <div className='flex gap-2'>
              <dt className='text-solid-gray-600'>分析日時</dt>
              <dd className='m-0 font-bold'>{formatDateTime(sop.analyzedAt)}</dd>
            </div>
          )}
        </dl>
      </div>

      <p role='note' className='rounded-8 border border-yellow-1000 bg-yellow-50 px-4 py-3'>
        デモ用の分析結果です。AIは接続されておらず、SOPの内容は読み取っていません。
      </p>

      {!hasResult ? (
        <p>このSOPの分析結果はまだありません。</p>
      ) : sop.gaps.length === 0 ? (
        <section aria-labelledby='nogap-h' className='flex flex-col gap-4 rounded-8 border border-solid-gray-420 p-6 md:p-8'>
          <h2 id='nogap-h' className='text-std-24B-150'>
            ギャップは検出されませんでした
          </h2>
          {sop.status === '確認済み' ? (
            <p>このSOPは確認済みです。</p>
          ) : (
            <div>
              <Button type='button' variant='solid-fill' size='md' onClick={confirmNoGap}>
                確認済みにする
              </Button>
            </div>
          )}
        </section>
      ) : (
        <>
          <section aria-label='判定状況' className='flex flex-wrap gap-x-8 gap-y-2'>
            <p>検出されたギャップ：{sop.gaps.length}件</p>
            <p>未判定：{count('未判定')}件</p>
            <p>確定：{count('確定')}件</p>
            <p>却下：{count('却下')}件</p>
          </section>
          {sop.status === '確認済み' && (
            <p role='status' className='rounded-8 border border-green-800 bg-green-50 px-4 py-3'>
              全てのギャップの判定が完了しました。SOPは「確認済み」になりました。
            </p>
          )}

          <div className='flex flex-wrap items-start gap-8'>
            <section aria-labelledby='gl-h' className='flex min-w-[20rem] flex-1 flex-col gap-4'>
              <h2 id='gl-h' className='text-std-24B-150'>
                ギャップ一覧
              </h2>
              <div className='overflow-x-auto'>
                <table className='w-full min-w-[26rem] border-collapse'>
                  <caption className='sr-only'>検出されたギャップ一覧</caption>
                  <thead>
                    <tr>
                      <th scope='col' className={th}>条項</th>
                      <th scope='col' className={th}>ギャップの内容</th>
                      <th scope='col' className={th}>状態</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sop.gaps.map((gap) => (
                      <tr key={gap.id} className={gap.id === selected?.id ? 'bg-blue-50' : undefined}>
                        <td className={td}>
                          <button
                            type='button'
                            aria-current={gap.id === selected?.id || undefined}
                            onClick={() => setSelectedId(gap.id)}
                            className='whitespace-nowrap text-blue-1000 underline underline-offset-[calc(3/16*1rem)] hover:decoration-[calc(3/16*1rem)] focus-visible:rounded-4 focus-visible:bg-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-black focus-visible:outline-offset-[calc(2/16*1rem)]'
                          >
                            条項 {gap.clause}
                          </button>
                        </td>
                        <td className={td}>{gap.description}</td>
                        <td className={td}>
                          <StatusChip status={statusOf(gap)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {selected && <GapDetail key={selected.id} sopId={sop.id} gap={selected} onDecide={(d) => decide(selected, d)} />}
          </div>
        </>
      )}
    </>
  );
}

function GapDetail({ sopId, gap, onDecide }: { sopId: string; gap: Gap; onDecide: (d: { kind: '確定' | '却下'; reason?: string }) => Promise<boolean> }) {
  const [reason, setReason, clearReason] = useDraft(`reason:${gap.id}`, '');
  const [error, setError] = useState('');
  const reasonId = useId();
  const errorId = useId();

  const reject = () => {
    if (!reason.trim()) {
      setError('却下の理由を入力してください。');
      return;
    }
    setError('');
    void onDecide({ kind: '却下', reason: reason.trim() }).then((ok) => ok && clearReason());
  };

  return (
    <section aria-labelledby='gd-h' className='flex min-w-[22rem] flex-1 flex-col gap-6 rounded-8 border border-solid-gray-420 p-6 md:p-8'>
      <h2 id='gd-h' className='text-std-24B-150'>
        ギャップの詳細：条項 {gap.clause}
      </h2>
      <p className='text-solid-gray-600'>{gap.clauseTitle}</p>

      <div className='flex flex-wrap gap-4'>
        <div className='min-w-[14rem] flex-1 rounded-8 bg-solid-gray-50 p-4'>
          <h3 className='text-std-16B-170'>規格の要求内容</h3>
          <p className='mt-2'>{gap.requirement}</p>
        </div>
        <div className='min-w-[14rem] flex-1 rounded-8 bg-solid-gray-50 p-4'>
          <h3 className='text-std-16B-170'>SOPの該当箇所</h3>
          <p className='mt-2'>{gap.sopLocation}</p>
        </div>
      </div>

      <div>
        <h3 className='text-std-16B-170'>ギャップの内容</h3>
        <p className='mt-2'>{gap.description}</p>
      </div>

      {gap.decision ? (
        <div className='flex flex-col gap-1 border-t border-solid-gray-420 pt-6'>
          <p className='font-bold'>判定：{gap.decision.kind}</p>
          <p>判定者：{gap.decision.by}</p>
          <p>判定日時：{formatDateTime(gap.decision.at)}</p>
          {gap.decision.reason && <p>却下理由：{gap.decision.reason}</p>}
        </div>
      ) : (
        <div className='flex flex-col gap-6 border-t border-solid-gray-420 pt-6'>
          <FormControlLabel>
            <Label htmlFor={reasonId}>却下する場合の理由</Label>
            <Textarea
              id={reasonId}
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              isError={!!error}
              aria-describedby={error ? errorId : undefined}
            />
            {error && <ErrorText id={errorId}>{error}</ErrorText>}
          </FormControlLabel>
          <div className='flex flex-wrap gap-4'>
            <Button type='button' variant='solid-fill' size='md' onClick={() => void onDecide({ kind: '確定' })}>
              確定する
            </Button>
            <Button type='button' variant='outline' size='md' onClick={reject}>
              却下する
            </Button>
          </div>
        </div>
      )}
      <CapaSection sopId={sopId} gap={gap} />
    </section>
  );
}

function CapaSection({ sopId, gap }: { sopId: string; gap: Gap }) {
  const { capas, createCapa } = useStore();
  const { notify } = useUi();
  const existing = capas.find((c) => c.source.gapId === gap.id);
  const [title, setTitle, clearTitle] = useDraft(`capa:${gap.id}:title`, '');
  const [assignee, setAssignee, clearAssignee] = useDraft(`capa:${gap.id}:assignee`, '');
  const [due, setDue, clearDue] = useDraft(`capa:${gap.id}:due`, '');
  const [errors, setErrors] = useState<{ title?: string; assignee?: string; due?: string; gap?: string }>({});
  const [attempt, setAttempt] = useState(0);
  const ids = { title: useId(), assignee: useId(), due: useId() };
  const confirmed = gap.decision?.kind === '確定';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!title.trim()) next.title = '件名を入力してください。';
    if (!assignee.trim()) next.assignee = '担当者を入力してください。';
    if (!due) next.due = '期限を入力してください。';
    else if (due < today()) next.due = '期限は本日以降の日付にしてください。';
    setErrors(next);
    setAttempt((n) => n + 1);
    if (Object.keys(next).length > 0) return;
    if (createCapa({ sopId, gapId: gap.id, title: title.trim(), assignee: assignee.trim(), due })) {
      clearTitle();
      clearAssignee();
      clearDue();
      notify('CAPAを起票しました。');
    }
  };

  return (
    <div className='flex flex-col gap-4 border-t border-solid-gray-420 pt-6'>
      <h3 className='text-std-16B-170'>CAPA</h3>
      {existing ? (
        <p>
          このギャップから{existing.no}が起票されています。
          <br />
          <Link href={`#/capa/${existing.id}`}>{existing.no}を開く</Link>
        </p>
      ) : !confirmed ? (
        <>
          <div>
            <Button type='button' variant='outline' size='md' onClick={() => setErrors({ gap: 'CAPAの起票には、ギャップの確定が必要です。' })}>
              CAPAを起票
            </Button>
          </div>
          {errors.gap && <ErrorText role='alert'>{errors.gap}</ErrorText>}
        </>
      ) : (
        <form noValidate onSubmit={submit} className='flex flex-col gap-4'>
          <ErrorSummary key={attempt} count={Object.keys(errors).filter((k) => k !== 'gap').length} />
          <FormControlLabel>
            <Label htmlFor={ids.title}>件名</Label>
            <Input id={ids.title} value={title} onChange={(e) => setTitle(e.target.value)} isError={!!errors.title} />
            {errors.title && <ErrorText>{errors.title}</ErrorText>}
          </FormControlLabel>
          <FormControlLabel>
            <Label htmlFor={ids.assignee}>担当者</Label>
            <Input id={ids.assignee} value={assignee} onChange={(e) => setAssignee(e.target.value)} isError={!!errors.assignee} />
            {errors.assignee && <ErrorText>{errors.assignee}</ErrorText>}
          </FormControlLabel>
          <FormControlLabel>
            <Label htmlFor={ids.due}>期限</Label>
            <Input id={ids.due} type='date' value={due} onChange={(e) => setDue(e.target.value)} isError={!!errors.due} />
            {errors.due && <ErrorText>{errors.due}</ErrorText>}
          </FormControlLabel>
          <div>
            <Button type='submit' variant='solid-fill' size='md'>
              CAPAを起票
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
