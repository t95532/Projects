import { APP_NAME } from '@applymate/resume-schema/brand';
import { createResume, createResumeFromProfile, type Profile, type ResumeDocument } from '@applymate/resume-schema';
import { ImportResume } from '../import/ImportResume.tsx';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { requestPersistenceOnce, useStoreState } from '../../app/StoreProvider.tsx';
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
    <Page title="My resumes" intro={<p>All resumes you create are saved in this browser and listed here.</p>}>
      {storeState.status === 'ready' ? <Library store={storeState.store} /> : <StorageNotice state={storeState} />}
    </Page>
  );
}

type DialogState =
  | { kind: 'none' }
  | { kind: 'create' }
  | { kind: 'rename'; item: ResumeSummary }
  | { kind: 'delete'; item: ResumeSummary }
  | { kind: 'delete-quarantined'; entry: QuarantineEntry };

function Library({ store }: { store: LocalStore }) {
  const { state, setSort } = useResumeList(store);
  const navigate = useNavigate();
  const profile = useProfile(store);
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

  const create = async ({
    title,
    targetRole,
    fromProfile,
  }: {
    title: string;
    targetRole: string;
    fromProfile: boolean;
  }) => {
    const doc = fromProfile && profile ? createResumeFromProfile(profile, { title }) : createResume({ title });
    await store.resumes.create(targetRole ? { ...doc, targetRole } : doc);
    notify({ tone: 'success', title: `Created “${title}”` });
    void requestPersistenceOnce(store);
    void navigate(`/resumes/${doc.id}`);
  };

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

  const createFromImport = async (doc: ResumeDocument) => {
    await store.resumes.create(doc);
    notify({
      tone: 'success',
      title: `Imported “${doc.title}”`,
      description: 'Check each section: job titles, employers and dates may need fixing.',
    });
    void requestPersistenceOnce(store);
    void navigate(`/resumes/${doc.id}`);
  };

  const createButton = (
    <div className="flex flex-wrap items-center gap-3">
      <Button onPress={() => setDialog({ kind: 'create' })}>Create resume</Button>
      <ImportResume onCreate={createFromImport} />
    </div>
  );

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
        <EmptyState title="No resumes yet" actions={createButton}>
          <p>Create your first resume. It is saved automatically in this browser — nothing is uploaded.</p>
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            {createButton}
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
          <p className="sr-only" aria-live="polite">
            {plural(state.items.length, 'resume', 'resumes')}
          </p>
          <ul aria-label="Resumes" className="grid gap-4 sm:grid-cols-2">
            {state.items.map((item) => (
              <ResumeCard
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
        isOpen={dialog.kind === 'create'}
        onOpenChange={(open) => !open && close()}
        heading="Create a resume"
        submitLabel="Create resume"
        initialTitle="My resume"
        withTargetRole
        withProfileOption={profile !== undefined}
        onSubmit={create}
      />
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
  item,
  onRename,
  onDuplicate,
  onDelete,
}: {
  item: ResumeSummary;
  onRename: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  return (
    // min-w-0: grid items default to their content width, which a truncated title would push past the viewport.
    <li className="flex min-w-0 items-start justify-between gap-3 rounded-card border border-line-subtle bg-surface p-5">
      <div className="min-w-0">
        <h2 className="truncate text-lg font-semibold">
          <Link to={`/resumes/${item.id}`} className="rounded-control text-primary underline-offset-4 hover:underline">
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

/** The master profile, if one exists (kept current across tabs). Unreadable profiles count as none. */
function useProfile(store: LocalStore): Profile | undefined {
  const [profile, setProfile] = useState<Profile | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    const load = () => {
      store.profiles.get().then(
        (p) => {
          if (!cancelled) setProfile(p);
        },
        () => {
          if (!cancelled) setProfile(undefined);
        },
      );
    };
    load();
    const unsubscribe = store.bus.subscribe((e) => {
      if (e.type === 'cleared' || (e.type !== 'erased' && e.table === 'profiles')) load();
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [store]);
  return profile;
}

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}
