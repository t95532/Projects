/** Backup helpers shared by the library reminder and the Privacy page. Heavy code loads on demand. */
import { downloadBlob } from '../../lib/download.ts';
import type { LocalStore } from '../../repositories/local/store.ts';

export const REMINDER_INTERVAL_MS = 30 * 24 * 60 * 60 * 1000;

const t = (iso: string) => new Date(iso).getTime();

/**
 * Backup reminder rule (DATABASE_SCHEMA.md §6 and §14.3, owner-approved): remind only when
 *  - there are changes that are not in a backup (the newest change is after the last export), and
 *  - 30 days have passed since the last export (or, if there never was one, since first use), and
 *  - the reminder was not dismissed in the last 30 days.
 * So a new user is not asked on day one, and nobody is asked while their latest backup is up to date.
 */
export function shouldRemindBackup(input: {
  now: Date;
  latestChangeAt: string | undefined;
  lastExportedAt: string | null;
  dismissedAt: string | null;
  firstUseAt: string;
}): boolean {
  const now = input.now.getTime();
  if (!input.latestChangeAt) return false;
  if (input.lastExportedAt && t(input.latestChangeAt) <= t(input.lastExportedAt)) return false;
  const since = input.lastExportedAt ?? input.firstUseAt;
  if (now - t(since) < REMINDER_INTERVAL_MS) return false;
  if (input.dismissedAt && now - t(input.dismissedAt) < REMINDER_INTERVAL_MS) return false;
  return true;
}

/** Exports everything and starts the download. Records the export time (stops the reminder). */
export async function downloadBackup(store: LocalStore): Promise<{ resumes: number; setAside: number }> {
  const [{ exportBackup }, { backupFileName }] = await Promise.all([
    import('../../repositories/local/dataAdmin.ts'),
    import('../../repositories/backup.ts'),
  ]);
  const now = new Date();
  const { json, counts } = await exportBackup(store, now);
  downloadBlob(new Blob([json], { type: 'application/json' }), backupFileName(now));
  return counts;
}
