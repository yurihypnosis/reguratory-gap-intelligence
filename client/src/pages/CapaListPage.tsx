import { useId, useState } from 'react';
import { td, th } from '../components/styles';
import { StatusChip } from '../components/StatusChip';
import { Checkbox } from '../dads/Checkbox';
import { FormControlLabel, Label } from '../dads/FormControlLabel';
import { Link } from '../dads/Link';
import { Select } from '../dads/Select';
import { useStore } from '../domain/store';
import type { Capa } from '../domain/types';
import { today } from '../format';

export const isOverdue = (capa: Capa) => capa.status !== '完了' && capa.due < today();

export function CapaListPage() {
  const { capas } = useStore();
  const [status, setStatus] = useState('');
  const [assignee, setAssignee] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const statusId = useId();
  const assigneeId = useId();

  const assignees = [...new Set(capas.map((c) => c.assignee))];
  const shown = capas.filter(
    (c) => (!status || c.status === status) && (!assignee || c.assignee === assignee) && (!overdueOnly || isOverdue(c)),
  );

  return (
    <>
      <h1 tabIndex={-1} className='text-std-32B-150 outline-none'>CAPA一覧</h1>

      <section aria-labelledby='cf-h' className='flex flex-col gap-4'>
        <h2 id='cf-h' className='text-std-24B-150'>
          絞り込み
        </h2>
        <div className='flex flex-wrap items-end gap-6'>
          <FormControlLabel>
            <Label htmlFor={statusId}>状態</Label>
            <Select id={statusId} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value=''>すべて</option>
              <option value='起票済み'>起票済み</option>
              <option value='対応中'>対応中</option>
              <option value='完了'>完了</option>
            </Select>
          </FormControlLabel>
          <FormControlLabel>
            <Label htmlFor={assigneeId}>担当者</Label>
            <Select id={assigneeId} value={assignee} onChange={(e) => setAssignee(e.target.value)}>
              <option value=''>すべて</option>
              {assignees.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </Select>
          </FormControlLabel>
          <Checkbox size='md' checked={overdueOnly} onChange={(e) => setOverdueOnly(e.target.checked)}>
            期限超過のみ
          </Checkbox>
        </div>
      </section>

      <section aria-labelledby='cl-h' className='flex flex-col gap-4'>
        <h2 id='cl-h' className='text-std-24B-150'>
          CAPA
        </h2>
        <p role='status'>該当：{shown.length}件</p>
        {shown.length === 0 ? (
          <p>該当するCAPAはありません。</p>
        ) : (
          <div className='overflow-x-auto'>
            <table className='w-full min-w-[56rem] border-collapse'>
              <caption className='sr-only'>CAPA一覧</caption>
              <thead>
                <tr>
                  <th scope='col' className={th}>番号</th>
                  <th scope='col' className={th}>件名</th>
                  <th scope='col' className={th}>起票元</th>
                  <th scope='col' className={th}>担当者</th>
                  <th scope='col' className={th}>期限</th>
                  <th scope='col' className={th}>状態</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((c) => (
                  <tr key={c.id}>
                    <td className={td}>
                      <Link href={`#/capa/${c.id}`}>{c.no}</Link>
                    </td>
                    <td className={td}>{c.title}</td>
                    <td className={td}>
                      {c.source.sopName}（{c.source.documentNo}）条項 {c.source.clause}
                    </td>
                    <td className={td}>{c.assignee}</td>
                    <td className={td}>{c.due.replaceAll('-', '/')}</td>
                    <td className={td}>
                      <span className='flex flex-wrap gap-2'>
                        <StatusChip status={c.status} />
                        {isOverdue(c) && <StatusChip status='期限超過' />}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
