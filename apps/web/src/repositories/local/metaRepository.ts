/** Installation metadata (DATABASE_SCHEMA.md §3.5). Never transmitted. */
import { newId } from '@applymate/resume-schema';
import type { ApplyMateDB } from './db.ts';

export const META_KEYS = {
  installId: 'installId',
  createdAt: 'createdAt',
  activeProfileId: 'activeProfileId',
  lastOpenedAppVersion: 'lastOpenedAppVersion',
} as const;

export type InstallInfo = { installId: string; createdAt: string };

/** Creates installId/createdAt on first run; returns them. Idempotent and race-safe (single transaction). */
export async function ensureInstallInfo(db: ApplyMateDB, now: () => Date = () => new Date()): Promise<InstallInfo> {
  return db.transaction('rw', db.meta, async () => {
    const [id, created] = await Promise.all([db.meta.get(META_KEYS.installId), db.meta.get(META_KEYS.createdAt)]);
    const installId = typeof id?.value === 'string' ? id.value : newId();
    const createdAt = typeof created?.value === 'string' ? created.value : now().toISOString();
    if (id?.value !== installId) await db.meta.put({ key: META_KEYS.installId, value: installId });
    if (created?.value !== createdAt) await db.meta.put({ key: META_KEYS.createdAt, value: createdAt });
    return { installId, createdAt };
  });
}
