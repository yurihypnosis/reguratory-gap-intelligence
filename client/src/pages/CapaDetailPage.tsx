import { useId, useState } from 'react';
import { panel } from '../components/styles';
import { StatusChip } from '../components/StatusChip';
import { ErrorSummary, useUi } from '../components/Ui';
import { BreadcrumbItem, BreadcrumbLink, BreadcrumbList, Breadcrumbs, BreadcrumbsLabel } from '../dads/Breadcrumbs';
import { Button } from '../dads/Button';
import { ErrorText } from '../dads/ErrorText';
import { FormControlLabel, Label } from '../dads/FormControlLabel';
import { Link } from '../dads/Link';
import { Textarea } from '../dads/Textarea';
import { useStore } from '../domain/store';
import type { Capa } from '../domain/types';
import { formatDate, formatDateTime } from '../format';
import { useDraft } from '../useDraft';
import { isOverdue } from './CapaListPage';

const WHY_COUNT = 5;

export function CapaDetailPage({ capaId }: { capaId: string }) {
  const { capas } = useStore();
  const capa = capas.find((c) => c.id === capaId);

  if (!capa) {
    return (
      <>
        <h1 tabIndex={-1} className='text-std-32B-150 outline-none'>CAPA詳細</h1>
        <p>該当するCAPAが見つかりません。</p>
        <Link href='#/capa'>CAPA一覧へ戻る</Link>
      </>
    );
  }

  return (
    <>
      <div className='flex flex-col gap-2'>
        <Breadcrumbs>
          <BreadcrumbsLabel className='sr-only'>現在位置</BreadcrumbsLabel>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href='#/capa'>CAPA一覧</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbItem isCurrent>CAPA詳細</BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumbs>
        <h1 tabIndex={-1} className='text-std-32B-150 outline-none'>CAPA詳細</h1>
        <div className='flex flex-col gap-1'>
          <p>番号：{capa.no}</p>
          <p className='font-bold'>件名：{capa.title}</p>
          <p className='flex flex-wrap items-center gap-2'>
            状態：{capa.status}
            <StatusChip status={capa.status} />
            {isOverdue(capa) && <StatusChip status='期限超過' />}
          </p>
          <p>期限：{capa.due.replaceAll('-', '/')}</p>
          <p>担当者：{capa.assignee}</p>
        </div>
      </div>

      <section aria-labelledby='src-h' className={panel}>
        <h2 id='src-h' className='text-std-24B-150'>
          起票元のギャップ
        </h2>
        <div className='flex flex-col gap-1'>
          <p>
            SOP：<Link href={`#/sop/${capa.source.sopId}`}>{capa.source.sopName}（{capa.source.documentNo}）</Link>
          </p>
          <p>条項：{capa.source.clause}</p>
          <p>ギャップの内容：{capa.source.description}</p>
        </div>
      </section>

      <CauseSection key={`${capa.id}-${capa.causeAdoptedAt ?? ''}`} capa={capa} />
      <ActionSection key={`${capa.id}-${capa.status}`} capa={capa} />
    </>
  );
}

function CauseSection({ capa }: { capa: Capa }) {
  const { proposeCause, adoptCause } = useStore();
  const { notify } = useUi();
  const [draft, setDraft] = useDraft<{ fromAi: boolean; ai?: string[]; whys: string[] } | null>(`cause:${capa.id}`, null);
  const [error, setError] = useState('');
  const done = capa.status === '完了';
  const baseId = useId();

  const adopt = () => {
    if (!draft) return;
    const whys = draft.whys.map((w) => w.trim()).filter(Boolean);
    if (whys.length === 0) {
      setError('原因分析を1つ以上入力してください。');
      return;
    }
    adoptCause(capa.id, whys, draft.fromAi ? draft.ai : undefined);
    setDraft(null);
    notify('原因分析を採用しました。');
  };

  return (
    <section aria-labelledby='ca-h' className={panel}>
      <h2 id='ca-h' className='text-std-24B-150'>
        原因分析（なぜの連鎖）
      </h2>

      {capa.whys.length > 0 ? (
        <div className='flex flex-col gap-1'>
          {capa.whys.map((w, i) => (
            <p key={i}>
              なぜ{i + 1}：{w}
            </p>
          ))}
          <p>採用者：{capa.causeAdoptedBy}</p>
          <p>採用日時：{capa.causeAdoptedAt && formatDateTime(capa.causeAdoptedAt)}</p>
        </div>
      ) : (
        <p>原因分析はまだ記録されていません。</p>
      )}

      {!done && !draft && (
        <div className='flex flex-wrap gap-4'>
          <Button
            type='button'
            variant='outline'
            size='md'
            onClick={() => {
              const ai = proposeCause(capa.id);
              setDraft({ fromAi: true, ai, whys: ai });
            }}
          >
            AIに原因の案を出してもらう
          </Button>
          <Button type='button' variant='outline' size='md' onClick={() => setDraft({ fromAi: false, whys: capa.whys.length ? capa.whys : Array(WHY_COUNT).fill('') })}>
            手入力で原因分析を書く
          </Button>
        </div>
      )}

      {draft && (
        <div className='flex flex-col gap-6 border-t border-solid-gray-420 pt-6'>
          {draft.fromAi ? (
            <p role='note' className='rounded-8 border border-yellow-1000 bg-yellow-50 px-4 py-3'>
              <strong>AIの案</strong>
              <br />
              AIの案です。編集して採用するまで、原因分析としては記録されません。
            </p>
          ) : (
            <p>手入力で原因分析を書きます。</p>
          )}
          {Array.from({ length: WHY_COUNT }, (_, i) => (
            <FormControlLabel key={i}>
              <Label htmlFor={`${baseId}-${i}`}>なぜ{i + 1}</Label>
              <Textarea
                id={`${baseId}-${i}`}
                rows={2}
                value={draft.whys[i] ?? ''}
                onChange={(e) => setDraft({ ...draft, whys: draft.whys.map((w, j) => (j === i ? e.target.value : w)) })}
              />
            </FormControlLabel>
          ))}
          {error && <ErrorText>{error}</ErrorText>}
          <div>
            <Button type='button' variant='solid-fill' size='md' onClick={adopt}>
              この内容を採用する
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

function ActionSection({ capa }: { capa: Capa }) {
  const { advanceCapa } = useStore();
  const { confirm, notify } = useUi();
  const [action, setAction, clearAction] = useDraft(`action:${capa.id}`, capa.action);
  const [completion, setCompletion, clearCompletion] = useDraft(`completion:${capa.id}`, capa.completion);
  const [errors, setErrors] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0);
  const actionId = useId();
  const completionId = useId();
  const done = capa.status === '完了';

  const advance = async (to: '対応中' | '完了') => {
    const next: string[] = [];
    if (!action.trim()) next.push('是正措置の内容を入力してください。');
    if (to === '完了') {
      if (capa.whys.length === 0) next.push('原因分析を採用してから完了にしてください。');
      if (!completion.trim()) next.push('完了の確認内容を入力してください。');
    }
    setErrors(next);
    setAttempt((n) => n + 1);
    if (next.length > 0) return;
    if (to === '完了') {
      const ok = await confirm({ title: 'このCAPAを完了にしますか？', body: '完了日と操作者が記録されます。完了後の再開は、この画面からはできません。' });
      if (!ok) return;
    }
    advanceCapa(capa.id, to, { action: action.trim(), completion: to === '完了' ? completion.trim() : undefined });
    clearAction();
    clearCompletion();
    notify(`CAPAの状態を「${to}」にしました。`);
  };

  return (
    <section aria-labelledby='ac-h' className={panel}>
      <h2 id='ac-h' className='text-std-24B-150'>
        是正措置と完了
      </h2>
      {done ? (
        <div className='flex flex-col gap-1'>
          <p>是正措置の内容：{capa.action}</p>
          <p>完了の確認内容：{capa.completion}</p>
          <p>完了日：{capa.completedAt && formatDate(capa.completedAt)}</p>
          <p>完了者：{capa.completedBy}</p>
        </div>
      ) : (
        <>
          <FormControlLabel>
            <Label htmlFor={actionId}>是正措置の内容</Label>
            <Textarea id={actionId} rows={3} value={action} onChange={(e) => setAction(e.target.value)} />
          </FormControlLabel>
          {capa.status === '対応中' && (
            <FormControlLabel>
              <Label htmlFor={completionId}>完了の確認内容</Label>
              <Textarea id={completionId} rows={3} value={completion} onChange={(e) => setCompletion(e.target.value)} />
            </FormControlLabel>
          )}
          <ErrorSummary key={attempt} count={errors.length} />
          {errors.length > 0 && (
            <div role='alert' className='flex flex-col gap-1'>
              {errors.map((m) => (
                <ErrorText key={m}>{m}</ErrorText>
              ))}
            </div>
          )}
          <div>
            {capa.status === '起票済み' ? (
              <Button type='button' variant='solid-fill' size='md' onClick={() => void advance('対応中')}>
                対応中にする
              </Button>
            ) : (
              <Button type='button' variant='solid-fill' size='md' onClick={() => void advance('完了')}>
                完了にする
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
