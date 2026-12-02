import { type FormEvent, useId, useState } from 'react';
import { linkButton, panel, td, th } from '../components/styles';
import { StatusChip } from '../components/StatusChip';
import { ErrorSummary, useUi } from '../components/Ui';
import { SOP_ACCEPT, SOP_ACCEPT_LABEL, SOP_MAX_FILE_SIZE } from '../config';
import { BreadcrumbItem, BreadcrumbLink, BreadcrumbList, Breadcrumbs, BreadcrumbsLabel } from '../dads/Breadcrumbs';
import { Button } from '../dads/Button';
import { ErrorText } from '../dads/ErrorText';
import { FileUploadInput, useFileUpload } from '../dads/FileUpload';
import { formatSize } from '../dads/FileUpload/utils';
import { FormControlLabel, Label, Legend, RequirementBadge, SupportText } from '../dads/FormControlLabel';
import { Link } from '../dads/Link';
import { Textarea } from '../dads/Textarea';
import { downloadFile, versionFileKey } from '../domain/persistence';
import { useStore } from '../domain/store';
import type { Sop, SopVersion } from '../domain/types';
import { formatDate, formatDateTime } from '../format';
import { useDraft } from '../useDraft';

export function VersionsPage({ sopId }: { sopId: string }) {
  const { sops } = useStore();
  const sop = sops.find((s) => s.id === sopId);
  const [selectedNo, setSelectedNo] = useState<number | null>(null);

  if (!sop) {
    return (
      <>
        <h1 tabIndex={-1} className='text-std-32B-150 outline-none'>SOP詳細（版履歴・承認）</h1>
        <p>該当するSOPが見つかりません。</p>
        <Link href='#/'>SOPライブラリへ戻る</Link>
      </>
    );
  }

  const versions = [...sop.versions].sort((a, b) => b.no - a.no);
  const effective = sop.versions.find((v) => v.status === '有効');
  const selected = versions.find((v) => v.no === selectedNo) ?? versions[0];

  return (
    <>
      <div className='flex flex-col gap-2'>
        <Breadcrumbs>
          <BreadcrumbsLabel className='sr-only'>現在位置</BreadcrumbsLabel>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href='#/'>SOPライブラリ</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbItem isCurrent>SOP詳細（版履歴・承認）</BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumbs>
        <h1 tabIndex={-1} className='text-std-32B-150 outline-none'>SOP詳細（版履歴・承認）</h1>
        <p className='font-bold'>
          {sop.name}（{sop.documentNo}）
        </p>
        <p>現在の有効版：{effective ? `版 ${effective.no}` : 'なし'}</p>
      </div>

      <section aria-labelledby='vh-h' className='flex flex-col gap-4'>
        <h2 id='vh-h' className='text-std-24B-150'>
          版履歴
        </h2>
        <div className='overflow-x-auto'>
          <table className='w-full min-w-[40rem] border-collapse'>
            <caption className='sr-only'>版履歴（新しい順）</caption>
            <thead>
              <tr>
                <th scope='col' className={th}>版</th>
                <th scope='col' className={th}>状態</th>
                <th scope='col' className={th}>登録日</th>
                <th scope='col' className={th}>登録者</th>
                <th scope='col' className={th}>承認者</th>
              </tr>
            </thead>
            <tbody>
              {versions.map((v) => (
                <tr key={v.no} className={v.no === selected.no ? 'bg-blue-50' : undefined}>
                  <td className={td}>
                    <button
                      type='button'
                      aria-current={v.no === selected.no || undefined}
                      onClick={() => setSelectedNo(v.no)}
                      className={linkButton}
                    >
                      版 {v.no}
                    </button>
                  </td>
                  <td className={td}>
                    <StatusChip status={v.status} />
                  </td>
                  <td className={td}>{formatDate(v.registeredAt)}</td>
                  <td className={td}>{v.registeredBy}</td>
                  <td className={td}>{v.approvedBy ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <VersionDetail key={`${sop.id}-${selected.no}`} sop={sop} version={selected} />
      <RevisionForm sop={sop} />
    </>
  );
}

function VersionDetail({ sop, version }: { sop: Sop; version: SopVersion }) {
  const { requestApproval, approveVersion, rejectVersion } = useStore();
  const { confirm, notify } = useUi();
  const [reason, setReason, clearReason] = useDraft(`reject:${sop.id}:${version.no}`, '');
  const [error, setError] = useState('');
  const [downloadError, setDownloadError] = useState('');
  const reasonId = useId();
  const errorId = useId();

  const reject = async () => {
    if (!reason.trim()) {
      setError('差戻しの理由を入力してください。');
      return;
    }
    setError('');
    const ok = await confirm({
      title: `版 ${version.no} を差戻しますか？`,
      body: `理由：${reason.trim()}。差戻した版は修正して、新しい版として登録し直します。取り消せません。`,
    });
    if (!ok) return;
    rejectVersion(sop.id, version.no, reason.trim());
    clearReason();
    notify(`版 ${version.no} を差戻しました。`);
  };

  const approve = async () => {
    const ok = await confirm({
      title: `版 ${version.no} を承認しますか？`,
      body: '承認すると、この版が有効になり、それまでの有効版は旧版になります。取り消せません。',
    });
    if (!ok) return;
    approveVersion(sop.id, version.no);
    notify(`版 ${version.no} を承認し、有効にしました。`);
  };

  const download = async () => {
    setDownloadError('');
    if (!(await downloadFile(versionFileKey(sop.id, version.no), version.fileName))) {
      setDownloadError('ファイルを取り出せませんでした。');
    }
  };

  return (
    <section aria-labelledby='vd-h' className={panel}>
      <h2 id='vd-h' className='text-std-24B-150'>
        版の詳細：版 {version.no}
      </h2>
      <div className='flex flex-col gap-1'>
        <p>状態：{version.status}</p>
        <p>ファイル名：{version.fileName}</p>
        <p>改訂内容：{version.note}</p>
        <p>登録日時：{formatDateTime(version.registeredAt)}</p>
        <p>登録者：{version.registeredBy}</p>
        {version.approvedBy && <p>承認者：{version.approvedBy}</p>}
        {version.approvedAt && <p>承認日時：{formatDateTime(version.approvedAt)}</p>}
        {version.rejectReason && <p>差戻し理由：{version.rejectReason}</p>}
      </div>
      <div>
        <Button type='button' variant='outline' size='md' onClick={download}>
          この版のファイルをダウンロード
        </Button>
        {downloadError && <ErrorText role='alert'>{downloadError}</ErrorText>}
      </div>

      {version.status === '下書き' && (
        <div className='border-t border-solid-gray-420 pt-6'>
          <Button type='button' variant='solid-fill' size='md' onClick={() => {
              requestApproval(sop.id, version.no);
              notify(`版 ${version.no} の承認を依頼しました。`);
            }}>
            承認を依頼する
          </Button>
        </div>
      )}
      {version.status === '承認待ち' && (
        <div className='flex flex-col gap-6 border-t border-solid-gray-420 pt-6'>
          <p className='text-solid-gray-600'>承認者の識別は未実装のため、デモ利用者が承認者を兼ねます。</p>
          <FormControlLabel>
            <Label htmlFor={reasonId}>差戻しの理由</Label>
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
            <Button type='button' variant='solid-fill' size='md' onClick={approve}>
              承認する
            </Button>
            <Button type='button' variant='outline' size='md' onClick={() => void reject()}>
              差戻す
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

function RevisionForm({ sop }: { sop: Sop }) {
  const { registerRevision } = useStore();
  const upload = useFileUpload({ accept: SOP_ACCEPT, maxFileSize: SOP_MAX_FILE_SIZE });
  const file = upload.files[0];
  const { notify } = useUi();
  const [note, setNote, clearNote] = useDraft(`rev:${sop.id}`, '');
  const [errors, setErrors] = useState<{ file?: string; note?: string }>({});
  const [attempt, setAttempt] = useState(0);
  const noteId = useId();
  const noteErr = useId();
  const hint = useId();
  const fileErr = useId();

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!file) next.file = '改訂版のファイルを選択してください。';
    if (!note.trim()) next.note = '改訂内容の説明を入力してください。';
    setErrors(next);
    setAttempt((n) => n + 1);
    if (Object.keys(next).length > 0 || file?.errors?.length || !file?.file) return;
    const no = Math.max(...sop.versions.map((v) => v.no)) + 1;
    void registerRevision(sop.id, { file: file.file, note: note.trim() }).then(() => notify(`改訂版（版 ${no}）を登録しました。`));
    upload.setFiles([]);
    upload.setErrors([]);
    clearNote();
  };

  return (
    <section aria-labelledby='rev-h' className={panel}>
      <h2 id='rev-h' className='text-std-24B-150'>
        改訂版を登録する
      </h2>
      <form noValidate onSubmit={onSubmit} className='flex flex-col gap-6'>
        <ErrorSummary key={attempt} count={Object.keys(errors).length + (file?.errors?.length ?? 0)} />
        <FormControlLabel as='fieldset'>
          <Legend>
            改訂版のファイル<RequirementBadge>※必須</RequirementBadge>
          </Legend>
          <SupportText id={hint}>
            対応形式：{SOP_ACCEPT_LABEL}／サイズ上限：{SOP_MAX_FILE_SIZE}
          </SupportText>
          <FileUploadInput ref={upload.inputRef} accept={SOP_ACCEPT} onChange={upload.handleInputChange} tabIndex={-1} />
          <div>
            <Button
              type='button'
              variant='outline'
              size='md'
              ref={upload.selectButtonRef}
              onClick={upload.handleSelectButtonClick}
              aria-describedby={`${hint} ${fileErr}`}
            >
              ファイルを選択
            </Button>
          </div>
          {file && (
            <p className='mt-2'>
              選択中：{file.name}（{formatSize(file.size)}）
            </p>
          )}
          <div id={fileErr} className='flex flex-col gap-1'>
            {file?.errors?.map((message) => <ErrorText key={message}>{message}</ErrorText>)}
            {errors.file && <ErrorText>{errors.file}</ErrorText>}
          </div>
        </FormControlLabel>
        <FormControlLabel>
          <Label htmlFor={noteId}>
            改訂内容の説明<RequirementBadge>※必須</RequirementBadge>
          </Label>
          <Textarea
            id={noteId}
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            isError={!!errors.note}
            aria-describedby={errors.note ? noteErr : undefined}
          />
          {errors.note && <ErrorText id={noteErr}>{errors.note}</ErrorText>}
        </FormControlLabel>
        <div>
          <Button type='submit' variant='solid-fill' size='md'>
            改訂版を登録する
          </Button>
        </div>
      </form>
    </section>
  );
}
