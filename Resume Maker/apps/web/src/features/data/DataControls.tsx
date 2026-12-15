/**
 * "Your data" on the Privacy page (DATABASE_SCHEMA.md §6, §9, §10): storage report, backup, restore and
 * delete everything. Storage is opened only when the user starts one of these actions, so visiting the
 * page creates no database. Heavy code (Dexie, Zod, the backup format) loads on demand.
 */
import { APP_NAME } from '@applymate/resume-schema/brand';
import { useEffect, useId, useState } from 'react';
import { FileTrigger } from 'react-aria-components';
import { useStoreControl } from '../../app/StoreProvider.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { ConfirmDialog } from '../../components/ui/Dialog.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { notify } from '../../components/ui/Toast.tsx';
import { formatDateTime } from '../../lib/download.ts';
import type { ImportPreview } from '../../repositories/backup.ts';
import type { ImportMode } from '../../repositories/local/dataAdmin.ts';
import { downloadBackup } from './backupActions.ts';

const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Please try again.');
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function DataControls() {
  const headingId = useId();
  return (
    <section id="your-data" aria-labelledby={headingId} className="mt-10 flex max-w-3xl flex-col gap-8">
      <h2 id={headingId} tabIndex={-1} className="text-xl font-semibold text-ink outline-none">
        Your data
      </h2>
      <StorageReport />
      <BackupAndRestore />
      <DeleteEverything />
    </section>
  );
}

// ── Storage report ──────────────────────────────────────────────────
type Report = { usage: number; quota: number; persisted: boolean | undefined } | 'unsupported';

function formatBytes(n: number): string {
  const units = ['bytes', 'KB', 'MB', 'GB', 'TB'];
  let v = n;
  let i = 0;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i++;
  }
  return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: i === 0 ? 0 : 1 }).format(v)} ${units[i]}`;
}

function StorageReport() {
  const { state } = useStoreControl();
  const temporary = state.status === 'ready' && state.store.temporary;
  const [report, setReport] = useState<Report | null>(null);

  useEffect(() => {
    let cancelled = false;
    const storage = typeof navigator !== 'undefined' ? navigator.storage : undefined;
    if (!storage || typeof storage.estimate !== 'function') {
      queueMicrotask(() => {
        if (!cancelled) setReport('unsupported');
      });
      return;
    }
    void Promise.all([
      storage.estimate(),
      typeof storage.persisted === 'function' ? storage.persisted() : undefined,
    ]).then(
      ([e, persisted]) => {
        if (!cancelled) setReport({ usage: e.usage ?? 0, quota: e.quota ?? 0, persisted });
      },
      () => {
        if (!cancelled) setReport('unsupported');
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-lg font-semibold text-ink">Storage on this device</h3>
      {temporary ? (
        <Notice tone="warning" title="Temporary mode: nothing is being saved">
          This browser isn’t letting {APP_NAME} store data, so your work exists only in this tab. Download a backup
          before you close it.
        </Notice>
      ) : null}
      {report === null ? <p className="text-ink-muted">Checking storage…</p> : null}
      {report === 'unsupported' ? (
        <p className="text-ink-muted">This browser does not report how much storage {APP_NAME} uses.</p>
      ) : null}
      {report !== null && report !== 'unsupported' ? <ReportDetails report={report} /> : null}
    </div>
  );
}

function ReportDetails({ report }: { report: Exclude<Report, 'unsupported'> }) {
  const share = report.quota > 0 ? report.usage / report.quota : 0;
  return (
    <>
      <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr]">
        <dt className="font-semibold text-ink">Used by this site</dt>
        <dd className="text-ink-muted">
          {formatBytes(report.usage)}
          {report.quota > 0 ? ` of about ${formatBytes(report.quota)} available` : ''}
        </dd>
        <dt className="font-semibold text-ink">Protected from automatic clean-up</dt>
        <dd className="text-ink-muted">
          {report.persisted === undefined
            ? 'Not reported by this browser'
            : report.persisted
              ? 'Yes. The browser will not clear this data to free space.'
              : 'No. If the device runs low on space, the browser may clear it. Keep a backup.'}
        </dd>
      </dl>
      {share >= 0.8 ? (
        <Notice tone="warning" title="Storage is almost full">
          {APP_NAME} is using {Math.round(share * 100)}% of the space this browser allows. Download a backup, then
          delete resumes you no longer need.
        </Notice>
      ) : null}
    </>
  );
}

// ── Backup and restore ──────────────────────────────────────────────
function BackupAndRestore() {
  const { acquire } = useStoreControl();
  const [busy, setBusy] = useState<'export' | 'read' | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);

  const exportAll = async () => {
    setBusy('export');
    try {
      const counts = await downloadBackup(await acquire());
      notify({
        tone: 'success',
        title: 'Backup downloaded',
        description: `${plural(counts.resumes, 'resume', 'resumes')} saved to the file.`,
      });
    } catch (e) {
      notify({ tone: 'danger', title: 'The backup could not be created', description: errorText(e) });
    } finally {
      setBusy(null);
    }
  };

  const read = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setBusy('read');
    setReadError(null);
    try {
      const { readBackupFile } = await import('../../repositories/backupReader.ts');
      const r = await readBackupFile(file);
      if (r.ok) setPreview(r.preview);
      else setReadError(r.message);
    } catch (e) {
      setReadError(errorText(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-lg font-semibold text-ink">Back up and restore</h3>
      <p className="text-ink-muted">
        A backup is a single file with all your resumes, your profile and your settings. Keep it somewhere safe, or use
        it to move your resumes to another browser or computer. It is created on this device and is not uploaded.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button onPress={() => void exportAll()} isPending={busy === 'export'}>
          Download a backup
        </Button>
        <FileTrigger acceptedFileTypes={['application/json', '.json']} onSelect={(f) => void read(f)}>
          <Button variant="secondary" isPending={busy === 'read'}>
            Restore from a backup…
          </Button>
        </FileTrigger>
      </div>
      {readError ? (
        <div role="alert">
          <Notice tone="danger" title="This file can’t be restored">
            {readError} Nothing was changed.
          </Notice>
        </div>
      ) : null}
      <RestoreDialog preview={preview} onClose={() => setPreview(null)} />
    </div>
  );
}

function RestoreDialog({ preview, onClose }: { preview: ImportPreview | null; onClose: () => void }) {
  const { acquire } = useStoreControl();
  const [mode, setMode] = useState<ImportMode>('add-copies');
  const [downloadingFirst, setDownloadingFirst] = useState(false);
  const groupId = useId();
  const replace = mode === 'replace-all';

  const apply = async () => {
    if (!preview) return;
    const store = await acquire();
    const { applyImport } = await import('../../repositories/local/dataAdmin.ts');
    const r = await applyImport(store, preview, mode);
    const parts = [
      plural(r.resumes, 'resume', 'resumes') + (replace ? ' restored' : ' added'),
      r.profile === 'imported'
        ? 'profile restored'
        : r.profile === 'kept-existing'
          ? 'your existing profile was kept'
          : null,
      r.setAside ? `${plural(r.setAside, 'record', 'records')} set aside (they can’t be opened)` : null,
    ].filter(Boolean);
    notify({
      tone: 'success',
      title: replace ? 'Backup restored' : 'Resumes added from the backup',
      description: `${parts.join('; ')}.`,
    });
    setMode('add-copies');
  };

  const downloadCurrent = async () => {
    setDownloadingFirst(true);
    try {
      await downloadBackup(await acquire());
    } catch (e) {
      notify({ tone: 'danger', title: 'The backup could not be created', description: errorText(e) });
    } finally {
      setDownloadingFirst(false);
    }
  };

  return (
    <ConfirmDialog
      isOpen={preview !== null}
      onOpenChange={(open) => {
        if (!open) {
          setMode('add-copies');
          onClose();
        }
      }}
      title="Restore from this backup?"
      confirmLabel={replace ? 'Replace everything' : `Add ${plural(preview?.resumes.length ?? 0, 'resume', 'resumes')}`}
      tone={replace ? 'danger' : 'primary'}
      onConfirm={apply}
    >
      {preview ? (
        <div className="flex flex-col gap-4">
          <p>
            Backup made <time dateTime={preview.exportedAt}>{formatDateTime(preview.exportedAt)}</time>:{' '}
            {plural(preview.resumes.length, 'resume', 'resumes')}
            {preview.profile ? ' and a profile' : ''}.
          </p>
          {preview.problems.length > 0 ? (
            <Notice tone="warning" title="Some items can’t be opened">
              <ul className="list-disc pl-5">
                {preview.problems.slice(0, 8).map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              <p className="mt-1">
                They will be kept aside, not deleted, so a newer version of {APP_NAME} can recover them.
              </p>
            </Notice>
          ) : null}
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 font-semibold">How should it be restored?</legend>
            <RadioOption
              name={groupId}
              value="add-copies"
              checked={!replace}
              onChange={() => setMode('add-copies')}
              label="Add as copies"
              hint="Keeps everything you have now and adds the backup’s resumes alongside."
            />
            <RadioOption
              name={groupId}
              value="replace-all"
              checked={replace}
              onChange={() => setMode('replace-all')}
              label="Replace everything"
              hint="Deletes all resumes, your profile and settings in this browser, then restores the backup."
            />
          </fieldset>
          {replace ? (
            <div className="flex flex-col items-start gap-2">
              <p>
                <strong>Everything currently in this browser will be replaced. This cannot be undone.</strong>
              </p>
              <Button variant="secondary" onPress={() => void downloadCurrent()} isPending={downloadingFirst}>
                Download a backup of current data first
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </ConfirmDialog>
  );
}

function RadioOption(props: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  label: string;
  hint: string;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <input
        type="radio"
        id={id}
        name={props.name}
        value={props.value}
        checked={props.checked}
        onChange={props.onChange}
        aria-describedby={`${id}-hint`}
        className="mt-3 size-5 shrink-0 accent-primary focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
      />
      <label htmlFor={id} className="flex min-h-11 flex-col justify-center py-1">
        <span className="font-medium text-ink">{props.label}</span>
        <span id={`${id}-hint`} className="text-sm text-ink-muted">
          {props.hint}
        </span>
      </label>
    </div>
  );
}

// ── Delete everything ───────────────────────────────────────────────
function DeleteEverything() {
  const { state, acquire, reset } = useStoreControl();
  const [open, setOpen] = useState(false);
  const [downloadingFirst, setDownloadingFirst] = useState(false);

  const erase = async () => {
    const { deleteEverything } = await import('../../repositories/local/dataAdmin.ts');
    const store = state.status === 'ready' ? state.store : undefined;
    await deleteEverything(store ? { store, ...store.location } : {});
    reset();
    notify({ tone: 'success', title: `All ${APP_NAME} data was deleted from this browser` });
  };

  const downloadFirst = async () => {
    setDownloadingFirst(true);
    try {
      await downloadBackup(await acquire());
    } catch (e) {
      notify({ tone: 'danger', title: 'The backup could not be created', description: errorText(e) });
    } finally {
      setDownloadingFirst(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-3">
      <h3 className="text-lg font-semibold text-ink">Delete everything</h3>
      <p className="text-ink-muted">
        Removes all resumes, your profile, photos and settings that {APP_NAME} stored in this browser. Other browsers
        and backup files you downloaded are not affected.
      </p>
      <Button variant="danger" onPress={() => setOpen(true)}>
        Delete everything…
      </Button>
      <ConfirmDialog
        isOpen={open}
        onOpenChange={setOpen}
        title={`Delete all ${APP_NAME} data from this browser?`}
        confirmLabel="Delete everything"
        tone="danger"
        onConfirm={erase}
      >
        <div className="flex flex-col items-start gap-3">
          <p>
            All resumes, your profile, photos and settings will be permanently deleted from this browser.{' '}
            <strong>This cannot be undone.</strong>
          </p>
          <Button variant="secondary" onPress={() => void downloadFirst()} isPending={downloadingFirst}>
            Download a backup first
          </Button>
        </div>
      </ConfirmDialog>
    </div>
  );
}
