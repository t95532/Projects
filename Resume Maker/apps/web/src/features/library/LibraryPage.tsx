import { TEMPLATES } from '@applymate/layout-engine';
import { DialogTrigger } from 'react-aria-components';
import { Dialog } from '../../components/ui/Dialog.tsx';
import { lazy, Suspense, useState } from 'react';
import { ResumeActions } from './ResumeActions.tsx';
import { APP_NAME } from '@applymate/resume-schema/brand';

import { Link } from 'react-router';
import { useStoreState } from '../../app/StoreProvider.tsx';
import { Page } from '../../components/Page.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { ConfirmDialog } from '../../components/ui/Dialog.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { MenuButton } from '../../components/ui/Overlay.tsx';
import { SelectField } from '../../components/ui/SelectField.tsx';
import { Loading, StorageNotice } from '../../app/StorageNotice.tsx';
import { BackupReminder } from './BackupReminder.tsx';
import { notify } from '../../components/ui/Toast.tsx';
import { downloadJson, formatDateTime } from '../../lib/download.ts';
import { ConflictError } from '../../repositories/errors.ts';
import type { LocalStore } from '../../repositories/local/store.ts';
import type { QuarantineEntry } from '../../repositories/local/quarantineRepository.ts';
import type { ResumeSummary } from '../../repositories/types.ts';
import { ResumeTitleDialog, TITLE_MAX } from './ResumeTitleDialog.tsx';
import { useResumeList, type LibrarySort } from './useResumeList.ts';

const LibraryPreview = lazy(async () => ({ default: (await import('./LibraryPreview.tsx')).LibraryPreview }));

const SORT_OPTIONS: { id: LibrarySort; label: string }[] = [
  { id: 'updated', label: 'Last edited' },
  { id: 'title', label: 'Name (A–Z)' },
  { id: 'created', label: 'Date created' },
];
const isSort = (k: unknown): k is LibrarySort => SORT_OPTIONS.some((o) => o.id === k);

const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Please try again.');

export function LibraryPage() {
  const storeState = useStoreState();
  return (
    <Page
      title="My resumes"
      intro={<p>Open a title to edit it. Your drafts are saved in this browser on this device.</p>}
    >
      {storeState.status === 'ready' ? <Library store={storeState.store} /> : <StorageNotice state={storeState} />}
    </Page>
  );
}

type DialogState =
  | { kind: 'none' }
  | { kind: 'rename'; item: ResumeSummary }
  | { kind: 'delete'; item: ResumeSummary }
  | { kind: 'delete-quarantined'; entry: QuarantineEntry };

function Library({ store }: { store: LocalStore }) {
  const { state, setSort } = useResumeList(store);
  const [grid, setGrid] = useState(true);
  const [query, setQuery] = useState('');
  const [dialog, setDialog] = useState<DialogState>({ kind: 'none' });
  const close = () => setDialog({ kind: 'none' });

  if (state.status === 'loading') return <Loading label="Loading your resumes" />;
  if (state.status === 'error') {
    return (
      <Notice tone="danger" title="Your resumes could not be loaded">
        {state.message}
      </Notice>
    );
  }

  const results = state.items.filter((item) =>
    [item.title, item.targetRole, item.fullName].some((value) =>
      value?.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
    ),
  );
  const rename = async (item: ResumeSummary, title: string) => {
    try {
      await store.resumes.rename(item.id, title, item.revision);
    } catch (e) {
      if (e instanceof ConflictError) {
        throw new Error('This resume was changed in another tab. The list has been refreshed — please try again.', {
          cause: e,
        });
      }
      throw e;
    }
    notify({ tone: 'success', title: `Renamed to “${title}”` });
  };

  const duplicate = async (item: ResumeSummary) => {
    const title = `Copy of ${item.title}`.slice(0, TITLE_MAX);
    try {
      await store.resumes.duplicate(item.id, title);
      notify({ tone: 'success', title: `Created “${title}”` });
    } catch (e) {
      notify({ tone: 'danger', title: 'Could not duplicate the resume', description: errorMessage(e) });
    }
  };

  const downloadQuarantined = async (entry: QuarantineEntry) => {
    downloadJson(
      {
        note: `${APP_NAME} could not open this record. It is provided as-is.`,
        reason: entry.reason,
        record: await store.quarantine.raw(entry.qid),
      },
      `${APP_NAME}-unreadable-resume-${entry.qid}.json`,
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <BackupReminder store={store} items={state.items} />
      {state.newerVersion > 0 ? (
        <Notice
          tone="warning"
          title={`${plural(state.newerVersion, 'resume was', 'resumes were')} saved by a newer version of ${APP_NAME}`}
        >
          Reload the page to update {APP_NAME} and open them. They have not been changed.
        </Notice>
      ) : null}

      {state.quarantined.length > 0 ? (
        <QuarantineNotice
          entries={state.quarantined}
          onDownload={(e) => void downloadQuarantined(e)}
          onDelete={(entry) => setDialog({ kind: 'delete-quarantined', entry })}
        />
      ) : null}

      {state.items.length === 0 ? (
        <section className="grid items-center gap-6 overflow-hidden rounded-3xl bg-linear-to-br from-[#fcf7f4] via-[#f6e8f0] to-[#eae4fa] p-6 sm:grid-cols-[3fr_2fr] sm:p-12">
          <div>
            <p className="text-sm font-semibold tracking-widest text-primary uppercase">Resume studio</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight">No resumes yet</h2>
            <p className="my-5 max-w-md leading-relaxed text-ink-muted">
              Create a resume or{' '}
              <Link className="text-primary underline" to="/#examples">
                browse resume examples
              </Link>
              . Already have a PDF or Word file? Import it and review the details.
            </p>
            <ResumeActions />
          </div>
          <div aria-hidden="true" className="relative mx-auto hidden h-64 w-48 sm:block">
            <img
              className="absolute inset-0 rotate-6 rounded-lg shadow-lg"
              src={import.meta.env.BASE_URL + 'templates/creative.png'}
              alt=""
            />
            <img
              className="absolute inset-0 -rotate-6 rounded-lg shadow-lg"
              src={import.meta.env.BASE_URL + 'templates/modern.png'}
              alt=""
            />
          </div>
        </section>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <ResumeActions />
            <div className="flex gap-1 rounded-xl bg-surface-sunken p-1">
              {['Grid', 'List'].map((view, i) => (
                <button
                  type="button"
                  key={view}
                  aria-pressed={grid === (i === 0)}
                  onClick={() => setGrid(i === 0)}
                  className="min-h-11 cursor-pointer rounded-lg px-4 text-sm font-semibold aria-pressed:bg-surface aria-pressed:text-primary aria-pressed:shadow-sm"
                >
                  {view}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-4">
            <label className="min-w-0 grow basis-56 text-sm font-medium">
              Search resumes
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Resume name, role or candidate"
                className="mt-2 block min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-base font-normal"
              />
            </label>
            <div className="w-full sm:w-56">
              <SelectField
                label="Sort by"
                options={SORT_OPTIONS}
                selectedKey={state.sort}
                onSelectionChange={(k) => {
                  if (isSort(k)) void setSort(k);
                }}
              />
            </div>
          </div>
          <p className="text-sm font-medium text-ink-muted" aria-live="polite">
            {plural(results.length, 'resume', 'resumes')}
          </p>
          {!results.length && (
            <EmptyState
              title="No matching resumes"
              actions={
                <Button variant="secondary" onPress={() => setQuery('')}>
                  Clear search
                </Button>
              }
            >
              Try a different name or role.
            </EmptyState>
          )}
          <ul aria-label="Resumes" className={grid ? 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3' : 'grid gap-3'}>
            {results.map((item) => (
              <ResumeCard
                grid={grid}
                store={store}
                key={item.id}
                item={item}
                onRename={() => setDialog({ kind: 'rename', item })}
                onDuplicate={() => void duplicate(item)}
                onDelete={() => setDialog({ kind: 'delete', item })}
              />
            ))}
          </ul>
        </>
      )}

      <ResumeTitleDialog
        isOpen={dialog.kind === 'rename'}
        onOpenChange={(open) => !open && close()}
        heading="Rename resume"
        submitLabel="Save name"
        initialTitle={dialog.kind === 'rename' ? dialog.item.title : ''}
        onSubmit={({ title }) => (dialog.kind === 'rename' ? rename(dialog.item, title) : Promise.resolve())}
      />
      <ConfirmDialog
        isOpen={dialog.kind === 'delete'}
        onOpenChange={(open) => !open && close()}
        title="Delete this resume?"
        confirmLabel="Delete resume"
        tone="danger"
        onConfirm={async () => {
          if (dialog.kind !== 'delete') return;
          await store.resumes.delete(dialog.item.id);
          notify({ tone: 'success', title: `Deleted “${dialog.item.title}”` });
        }}
      >
        <p>
          “{dialog.kind === 'delete' ? dialog.item.title : ''}” will be permanently deleted from this browser.{' '}
          <strong>This cannot be undone.</strong>
        </p>
      </ConfirmDialog>
      <ConfirmDialog
        isOpen={dialog.kind === 'delete-quarantined'}
        onOpenChange={(open) => !open && close()}
        title="Delete unreadable data permanently?"
        confirmLabel="Delete permanently"
        tone="danger"
        onConfirm={async () => {
          if (dialog.kind !== 'delete-quarantined') return;
          await store.quarantine.delete(dialog.entry.qid);
          notify({ tone: 'success', title: 'Unreadable data deleted' });
        }}
      >
        <p>
          Consider downloading it first. <strong>This cannot be undone.</strong>
        </p>
      </ConfirmDialog>
    </div>
  );
}

function ResumeCard({
  grid,
  store,
  item,
  onRename,
  onDuplicate,
  onDelete,
}: {
  grid: boolean;
  store: LocalStore;
  item: ResumeSummary;
  onRename: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const template = TEMPLATES[item.templateId];

  return (
    <li className="flex min-w-0 flex-col rounded-card border border-line-subtle bg-surface p-3 shadow-sm transition-shadow hover:shadow-md">
      {grid && (
        <div
          aria-hidden="true"
          className="relative flex h-44 justify-center overflow-hidden rounded-xl bg-linear-to-br from-[#f9eef4] to-[#ebe7f5] pt-5"
        >
          <div className="w-44 overflow-hidden rounded-t bg-white p-4 text-[8px] text-[#322739] shadow-lg">
            <p className="truncate border-b border-[#a4577c] pb-2 text-xs font-bold">
              {item.fullName.trim() || item.title}
            </p>
            <div className={template?.columns === 2 ? 'grid grid-cols-2 gap-x-2' : ''}>
              {item.outline?.labels.map((label, i) => (
                <div key={i} className="mt-2 min-w-0">
                  <p className="truncate font-bold text-[#813358]">{label}</p>
                  <div className="my-1 h-0.5 bg-[#d1cbd5]" />
                  <div className="h-0.5 w-2/3 bg-[#d1cbd5]" />
                </div>
              ))}
            </div>
          </div>
          <span className="absolute bottom-2 left-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-ink shadow-sm">
            {template?.name ?? item.templateId}
          </span>
        </div>
      )}
      <div className="flex grow items-start justify-between gap-3 px-2 py-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold">
            <Link
              to={`/resumes/${item.id}`}
              className="flex min-h-11 items-center rounded-control wrap-anywhere text-primary underline-offset-4 hover:underline"
            >
              {item.title.trim() || 'Untitled resume'}
            </Link>
          </h2>
          {item.targetRole ? <p className="truncate text-sm text-ink">{item.targetRole}</p> : null}
          <p className="mt-1 text-sm text-ink-muted">
            Last edited <time dateTime={item.updatedAt}>{formatDateTime(item.updatedAt)}</time>
          </p>
        </div>
        <MenuButton
          label={`Actions for ${item.title}`}
          actions={[
            { id: 'rename', label: 'Rename…', onAction: onRename },
            { id: 'duplicate', label: 'Duplicate', onAction: onDuplicate },
            { id: 'delete', label: 'Delete…', tone: 'danger', onAction: onDelete },
          ]}
        />
      </div>
      <div
        className={
          grid
            ? 'grid gap-3 border-t border-line-subtle px-2 pt-3'
            : 'flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle px-2 pt-3'
        }
      >
        <div className="min-w-0 grow text-sm text-ink-muted">
          {!grid && <strong>{template?.name} · </strong>}
          {item.outline && (
            <>
              Completeness <strong className="text-primary">{item.outline.percent}%</strong>
              <progress
                className="mt-2 block h-1.5 w-full max-w-xs overflow-hidden rounded-full accent-primary"
                aria-label={`Completeness of ${item.title}`}
                value={item.outline.percent}
                max={100}
              />
            </>
          )}
        </div>
        <DialogTrigger>
          <Button variant="secondary">Preview and download</Button>
          <Dialog title={item.title} wide>
            {({ close }) => (
              <>
                <div className="mb-3 flex justify-end">
                  <Button variant="secondary" onPress={close}>
                    Close
                  </Button>
                </div>
                <Suspense fallback={<output>Loading preview…</output>}>
                  <LibraryPreview store={store} id={item.id} />
                </Suspense>
              </>
            )}
          </Dialog>
        </DialogTrigger>
      </div>
    </li>
  );
}

function QuarantineNotice({
  entries,
  onDownload,
  onDelete,
}: {
  entries: QuarantineEntry[];
  onDownload: (e: QuarantineEntry) => void;
  onDelete: (e: QuarantineEntry) => void;
}) {
  return (
    <Notice tone="warning" title={`${plural(entries.length, 'resume', 'resumes')} could not be opened`}>
      <p>The saved data is damaged, so it has been set aside instead of deleted. You can download it or remove it.</p>
      <ul className="mt-3 flex flex-col gap-2">
        {entries.map((e, i) => {
          const which = `unreadable resume ${i + 1}`;
          return (
            <li key={e.qid} className="flex flex-wrap items-center gap-3">
              <span className="text-ink">
                Item {i + 1}, set aside <time dateTime={e.quarantinedAt}>{formatDateTime(e.quarantinedAt)}</time>
              </span>
              <Button variant="secondary" onPress={() => onDownload(e)} aria-label={`Download data for ${which}`}>
                Download data
              </Button>
              <Button variant="ghost" onPress={() => onDelete(e)} aria-label={`Delete ${which} permanently`}>
                Delete permanently
              </Button>
            </li>
          );
        })}
      </ul>
    </Notice>
  );
}

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}
