import { type FormEvent, useId, useRef, useState } from 'react';
import { StatusChip } from '../components/StatusChip';
import { ErrorSummary, useUi } from '../components/Ui';
import { SOP_ACCEPT, SOP_ACCEPT_LABEL, SOP_MAX_FILE_SIZE, STANDARDS } from '../config';
import { Button } from '../dads/Button';
import { ErrorText } from '../dads/ErrorText';
import { FileUploadInput, useFileUpload } from '../dads/FileUpload';
import { formatSize } from '../dads/FileUpload/utils';
import { FormControlLabel, Label, Legend, RequirementBadge, SupportText } from '../dads/FormControlLabel';
import { Input } from '../dads/Input';
import { Link } from '../dads/Link';
import { Select } from '../dads/Select';
import { downloadFile, versionFileKey } from '../domain/persistence';
import { useStore } from '../domain/store';
import type { Sop } from '../domain/types';
import { formatDate } from '../format';
import { useDraft } from '../useDraft';

type FormErrors = { file?: string; name?: string; no?: string };

const th = 'bg-solid-gray-50 border-b-2 border-solid-gray-536 px-4 py-3 text-left text-std-16B-170';
const td = 'border-b border-solid-gray-420 px-4 py-4 align-middle';

export function LibraryPage() {
  const { sops, isDuplicate, registerSop, startAnalysis } = useStore();
  const upload = useFileUpload({ accept: SOP_ACCEPT, maxFileSize: SOP_MAX_FILE_SIZE });
  const file = upload.files[0];

  const { notify } = useUi();
  const [name, setName, clearName] = useDraft('register:name', '');
  const [documentNo, setDocumentNo, clearNo] = useDraft('register:no', '');
  const [errors, setErrors] = useState<FormErrors>({});
  const [attempt, setAttempt] = useState(0);

  const [downloadError, setDownloadError] = useState('');
  const [targetId, setTargetId] = useState<string | null>(null);
  const [standard, setStandard] = useState('');
  const [standardError, setStandardError] = useState('');
  const panelHeading = useRef<HTMLHeadingElement>(null);

  const ids = { name: useId(), no: useId(), nameErr: useId(), noErr: useId(), fileErr: useId(), std: useId(), stdErr: useId(), hint: useId() };
  const target = sops.find((s) => s.id === targetId);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: FormErrors = {};
    if (!file) next.file = 'SOPファイルを選択してください。';
    if (!name.trim()) next.name = 'SOP名を入力してください。';
    const no = documentNo.trim();
    if (!no) next.no = '文書番号を入力してください。';
    else if (isDuplicate(no)) next.no = 'この文書番号は既に登録されています。';
    setErrors(next);
    setAttempt((n) => n + 1);
    if (Object.keys(next).length > 0 || file?.errors?.length) return;

    if (!file?.file) return;
    void registerSop({ name: name.trim(), documentNo: no, file: file.file }).then(() => notify('SOPを登録しました。'));
    upload.setFiles([]);
    upload.setErrors([]);
    clearName();
    clearNo();
  };

  // 有効な版のファイルを取り出す（有効な版がなければ版1）
  const download = async (sop: Sop) => {
    setDownloadError('');
    const version = sop.versions.find((v) => v.status === '有効') ?? sop.versions[0];
    if (!(await downloadFile(versionFileKey(sop.id, version.no), version.fileName))) setDownloadError('ファイルを取り出せませんでした。');
  };

  const openPanel = (id: string) => {
    setTargetId(id);
    setStandard('');
    setStandardError('');
    setTimeout(() => panelHeading.current?.focus(), 0);
  };

  const runAnalysis = (e: FormEvent) => {
    e.preventDefault();
    if (!standard) {
      setStandardError('対象規格を選択してください。');
      return;
    }
    if (targetId) startAnalysis(targetId, standard);
    setTargetId(null);
  };

  return (
    <>
      <div>
        <h1 tabIndex={-1} className='text-std-32B-150 outline-none'>SOPライブラリ</h1>
      </div>

      <section aria-labelledby='reg-h' className='rounded-8 border border-solid-gray-420 p-6 md:p-8'>
        <h2 id='reg-h' className='text-std-24B-150'>
          SOPを登録する
        </h2>
        <form noValidate onSubmit={onSubmit} className='mt-6 flex flex-col gap-6'>
          <ErrorSummary key={attempt} count={Object.keys(errors).length + (file?.errors?.length ?? 0)} />
          <FormControlLabel as='fieldset'>
            <Legend>
              SOPファイル<RequirementBadge>※必須</RequirementBadge>
            </Legend>
            <SupportText id={ids.hint}>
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
                aria-describedby={`${ids.hint} ${ids.fileErr}`}
              >
                ファイルを選択
              </Button>
            </div>
            {file && (
              <p className='mt-2'>
                選択中：{file.name}（{formatSize(file.size)}）
              </p>
            )}
            <div id={ids.fileErr} className='flex flex-col gap-1'>
              {file?.errors?.map((message) => <ErrorText key={message}>{message}</ErrorText>)}
              {errors.file && <ErrorText>{errors.file}</ErrorText>}
            </div>
          </FormControlLabel>

          <div className='flex flex-wrap gap-6'>
            <FormControlLabel className='min-w-[18rem] flex-1'>
              <Label htmlFor={ids.name}>
                SOP名<RequirementBadge>※必須</RequirementBadge>
              </Label>
              <Input
                id={ids.name}
                value={name}
                onChange={(e) => setName(e.target.value)}
                isError={!!errors.name}
                aria-describedby={errors.name ? ids.nameErr : undefined}
              />
              {errors.name && <ErrorText id={ids.nameErr}>{errors.name}</ErrorText>}
            </FormControlLabel>
            <FormControlLabel className='min-w-[18rem] flex-1'>
              <Label htmlFor={ids.no}>
                文書番号<RequirementBadge>※必須</RequirementBadge>
              </Label>
              <Input
                id={ids.no}
                value={documentNo}
                onChange={(e) => setDocumentNo(e.target.value)}
                isError={!!errors.no}
                aria-describedby={errors.no ? ids.noErr : undefined}
              />
              {errors.no && <ErrorText id={ids.noErr}>{errors.no}</ErrorText>}
            </FormControlLabel>
          </div>

          <div>
            <Button type='submit' variant='solid-fill' size='md'>
              登録する
            </Button>
          </div>
        </form>
      </section>

      <section aria-labelledby='list-h' className='flex flex-col gap-4'>
        <h2 id='list-h' className='text-std-24B-150'>
          登録済みのSOP
        </h2>
        {sops.length === 0 ? (
          <p>登録済みのSOPはありません。</p>
        ) : (
          <div className='overflow-x-auto'>
            <table className='w-full min-w-[60rem] border-collapse'>
              <caption className='sr-only'>登録済みのSOP一覧</caption>
              <thead>
                <tr>
                  <th scope='col' className={th}>SOP名</th>
                  <th scope='col' className={th}>文書番号</th>
                  <th scope='col' className={th}>登録日</th>
                  <th scope='col' className={th}>分析状態</th>
                  <th scope='col' className={th}>操作</th>
                  <th scope='col' className={th}>ファイル</th>
                  <th scope='col' className={th}>版</th>
                </tr>
              </thead>
              <tbody>
                {sops.map((sop) => (
                  <tr key={sop.id}>
                    <td className={td}>{sop.name}</td>
                    <td className={td}>{sop.documentNo}</td>
                    <td className={td}>{formatDate(sop.registeredAt)}</td>
                    <td className={td}>
                      <StatusChip status={sop.status} />
                    </td>
                    <td className={td}>
                      {sop.status === '未分析' && (
                        <Button type='button' variant='outline' size='sm' onClick={() => openPanel(sop.id)}>
                          このSOPを分析する
                        </Button>
                      )}
                      {sop.status === '失敗' && (
                        <Button
                          type='button'
                          variant='outline'
                          size='sm'
                          onClick={() => sop.standard && startAnalysis(sop.id, sop.standard)}
                        >
                          再実行
                        </Button>
                      )}
                      {(sop.status === '分析済み' || sop.status === '確認済み') && (
                        <Link href={`#/sop/${sop.id}`}>結果を見る</Link>
                      )}
                      {sop.status === '分析中' && <span aria-hidden='true'>—</span>}
                    </td>
                    <td className={td}>
                      <Button type='button' variant='outline' size='sm' onClick={() => download(sop)}>
                        ダウンロード<span className='sr-only'>（{sop.name}）</span>
                      </Button>
                    </td>
                    <td className={td}>
                      <Link href={`#/sop/${sop.id}/versions`}>版履歴</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {downloadError && <ErrorText role='alert'>{downloadError}</ErrorText>}
      </section>

      {target && (
        <section aria-labelledby='run-h' className='rounded-8 border border-solid-gray-420 p-6 md:p-8'>
          <h2 id='run-h' ref={panelHeading} tabIndex={-1} className='text-std-24B-150 outline-none'>
            分析を実行する
          </h2>
          <form noValidate onSubmit={runAnalysis} className='mt-6 flex flex-col gap-6'>
            <p>
              選択中のSOP：<strong>{target.name}（{target.documentNo}）</strong>
            </p>
            <FormControlLabel>
              <Label htmlFor={ids.std}>
                対象規格<RequirementBadge>※必須</RequirementBadge>
              </Label>
              <Select
                id={ids.std}
                value={standard}
                onChange={(e) => setStandard(e.target.value)}
                isError={!!standardError}
                aria-describedby={standardError ? ids.stdErr : undefined}
              >
                <option value=''>選択してください</option>
                {STANDARDS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
              {standardError && <ErrorText id={ids.stdErr}>{standardError}</ErrorText>}
            </FormControlLabel>
            <div className='flex flex-wrap gap-4'>
              <Button type='submit' variant='solid-fill' size='md'>
                分析を実行
              </Button>
              <Button type='button' variant='outline' size='md' onClick={() => setTargetId(null)}>
                キャンセル
              </Button>
            </div>
          </form>
        </section>
      )}
    </>
  );
}
