import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { notify } from '../../components/ui/Toast.tsx';
import type { LocalStore } from '../../repositories/local/store.ts';
import type { ResumeSummary } from '../../repositories/types.ts';
import { downloadBackup, shouldRemindBackup } from '../data/backupActions.ts';

/** Library reminder to download a backup (browsers can clear site data; DATABASE_SCHEMA.md §6). */
export function BackupReminder({ store, items }: { store: LocalStore; items: ResumeSummary[] }) {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const latestChangeAt = items.reduce<string | undefined>(
    (m, i) => (!m || i.updatedAt > m ? i.updatedAt : m),
    undefined,
  );

  useEffect(() => {
    if (store.temporary) return; // temporary mode has its own, permanent banner
    let cancelled = false;
    void Promise.all([
      store.settings.get('backup.lastExportedAt'),
      store.settings.get('backup.reminderDismissedAt'),
    ]).then(([lastExportedAt, dismissedAt]) => {
      if (cancelled) return;
      setShow(
        shouldRemindBackup({
          now: new Date(),
          latestChangeAt,
          lastExportedAt,
          dismissedAt,
          firstUseAt: store.install.createdAt,
        }),
      );
    });
    return () => {
      cancelled = true;
    };
  }, [store, latestChangeAt]);

  if (!show) return null;

  const download = async () => {
    setBusy(true);
    try {
      await downloadBackup(store);
      setShow(false);
      notify({ tone: 'success', title: 'Backup downloaded' });
    } catch (e) {
      notify({
        tone: 'danger',
        title: 'The backup could not be created',
        description: e instanceof Error ? e.message : '',
      });
    } finally {
      setBusy(false);
    }
  };
  const later = async () => {
    await store.settings.set('backup.reminderDismissedAt', new Date().toISOString());
    setShow(false);
  };

  return (
    <Notice tone="info" title="Time to back up your resumes">
      <p>
        Your resumes are saved only in this browser. Clearing browser data or changing computers would lose them. A
        backup file keeps a copy you control.
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <Button onPress={() => void download()} isPending={busy}>
          Download a backup
        </Button>
        <Button variant="secondary" onPress={() => void later()}>
          Remind me in 30 days
        </Button>
      </div>
    </Notice>
  );
}
