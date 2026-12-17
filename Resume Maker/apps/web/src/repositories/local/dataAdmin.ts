/**
 * Whole-database operations (DATABASE_SCHEMA.md §8 DataAdmin, §9 backup, §10 deletion).
 *
 * - Export reads everything, including records that cannot be opened, so nothing is left behind.
 * - Import writes in ONE transaction: if anything fails, nothing is written.
 * - "Delete everything" deletes the whole IndexedDB database and tells other tabs.
 */
import { APP_NAME } from '@applymate/resume-schema/brand';
import {
  cloneProfileWithNewIds,
  cloneWithNewIds,
  parseProfile,
  parseResumeDocument,
  type Profile,
  type ResumeDocument,
} from '@applymate/resume-schema';
import { APP_VERSION } from '../../app/version.ts';
import {
  base64ToBytes,
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  bytesToBase64,
  PORTABLE_SETTINGS,
  type BackupAsset,
  type BackupFile,
  type ImportPreview,
  type SetAsideRecord,
} from '../backup.ts';
import { mapStorageError } from '../errors.ts';
import type { AssetRecord } from '../types.ts';
import { ChangeBus, CHANNEL_NAME } from './changeBus.ts';
import { clearAllDrafts } from './draftStore.ts';
import { clearIntroSeen } from './introStore.ts';
import { ApplyMateDB, DB_NAME, type DexieDeps } from './db.ts';
import { META_KEYS } from './metaRepository.ts';
import type { LocalStore } from './store.ts';

const TITLE_MAX = 120;

function photoIdOf(doc: { basics: { photoAssetId?: string | undefined } }): string | undefined {
  return doc.basics.photoAssetId;
}

async function sha256Hex(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ── Export ──────────────────────────────────────────────────────────
/** Builds a backup file. Also used to save a single resume when storage is full. */
export function buildBackup(parts: {
  resumes: ResumeDocument[];
  profile?: Profile | undefined;
  assets?: BackupAsset[];
  settings?: BackupFile['settings'];
  setAside?: SetAsideRecord[];
  now?: Date;
}): BackupFile {
  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: (parts.now ?? new Date()).toISOString(),
    appVersion: APP_VERSION,
    ...(parts.profile ? { profile: parts.profile } : {}),
    resumes: parts.resumes,
    assets: parts.assets ?? [],
    settings: parts.settings ?? {},
    setAside: parts.setAside ?? [],
  };
}

export async function exportBackup(
  store: LocalStore,
  now = new Date(),
): Promise<{ json: string; counts: { resumes: number; setAside: number } }> {
  const { db } = store;
  try {
    const resumes: ResumeDocument[] = [];
    const setAside: SetAsideRecord[] = [];
    for (const raw of await db.resumes.toArray()) {
      const r = parseResumeDocument(raw);
      if (r.ok) resumes.push(r.value);
      else {
        const reason =
          r.reason === 'newer-version' ? `Saved by a newer version of ${APP_NAME}.` : `Damaged: ${r.issues.join('; ')}`;
        setAside.push({ table: 'resumes', reason, record: raw });
      }
    }

    let profile: Profile | undefined;
    const pointer = await db.meta.get(META_KEYS.activeProfileId);
    if (typeof pointer?.value === 'string') {
      const raw = await db.profiles.get(pointer.value);
      if (raw !== undefined) {
        const p = parseProfile(raw);
        if (p.ok) profile = p.value;
        else
          setAside.push({
            table: 'profiles',
            reason:
              p.reason === 'newer-version'
                ? `Saved by a newer version of ${APP_NAME}.`
                : `Damaged: ${p.issues.join('; ')}`,
            record: raw,
          });
      }
    }

    for (const q of await db.quarantine.toArray()) {
      if (q.table === 'resumes' || q.table === 'profiles')
        setAside.push({ table: q.table, reason: q.reason, record: q.record });
    }

    const referenced = new Set<string>();
    for (const d of [...resumes, ...(profile ? [profile] : [])]) {
      const id = photoIdOf(d);
      if (id) referenced.add(id);
    }
    const assets: BackupAsset[] = [];
    for (const a of await db.assets.bulkGet([...referenced])) {
      if (!a) continue;
      assets.push({
        id: a.id,
        mimeType: a.mimeType,
        width: a.width,
        height: a.height,
        sha256: a.sha256,
        dataBase64: bytesToBase64(new Uint8Array(await a.bytes.arrayBuffer())),
      });
    }

    const settings: BackupFile['settings'] = {};
    for (const key of PORTABLE_SETTINGS) settings[key] = await store.settings.get(key);

    const file = buildBackup({ resumes, profile, assets, settings, setAside, now });
    await store.settings.set('backup.lastExportedAt', now.toISOString());
    return { json: JSON.stringify(file, null, 2), counts: { resumes: resumes.length, setAside: setAside.length } };
  } catch (e) {
    throw mapStorageError(e);
  }
}

// ── Import ──────────────────────────────────────────────────────────
export type ImportMode = 'add-copies' | 'replace-all';
export type ImportResult = {
  resumes: number;
  setAside: number;
  profile: 'imported' | 'kept-existing' | 'none';
};

type PreparedAsset = { source: BackupAsset; blob: Blob; sha256: string };

/** Decodes photos and recomputes their hashes BEFORE the transaction (non-IndexedDB awaits would end it). */
async function prepareAssets(assets: BackupAsset[]): Promise<PreparedAsset[]> {
  const out: PreparedAsset[] = [];
  for (const a of assets) {
    const bytes = base64ToBytes(a.dataBase64);
    out.push({ source: a, blob: new Blob([bytes], { type: a.mimeType }), sha256: await sha256Hex(bytes) });
  }
  return out;
}

function uniqueTitle(title: string, taken: Set<string>): string {
  if (!taken.has(title)) return title;
  const base = `${title} (imported)`.slice(0, TITLE_MAX);
  let candidate = base;
  for (let n = 2; taken.has(candidate); n++) candidate = `${title} (imported ${n})`.slice(0, TITLE_MAX);
  return candidate;
}

export async function applyImport(
  store: LocalStore,
  preview: ImportPreview,
  mode: ImportMode,
  now = new Date(),
): Promise<ImportResult> {
  const { db } = store;
  const prepared = await prepareAssets(preview.assets);
  const stamp = now.toISOString();
  const quarantineRows = preview.setAside.map((s) => ({
    table: s.table,
    quarantinedAt: stamp,
    reason: s.reason,
    record: s.record,
  }));
  const tables = [db.resumes, db.profiles, db.assets, db.settings, db.meta, db.quarantine];

  try {
    if (mode === 'replace-all') {
      await db.transaction('rw', tables, async () => {
        await Promise.all([
          db.resumes.clear(),
          db.profiles.clear(),
          db.assets.clear(),
          db.settings.clear(),
          db.quarantine.clear(),
        ]);
        await db.meta.delete(META_KEYS.activeProfileId);
        const assetRows: AssetRecord[] = prepared.map((p) => ({
          id: p.source.id,
          mimeType: p.source.mimeType,
          width: p.source.width,
          height: p.source.height,
          bytes: p.blob,
          sha256: p.sha256,
          createdAt: stamp,
        }));
        await db.assets.bulkAdd(assetRows);
        await db.resumes.bulkAdd(preview.resumes);
        if (preview.profile) {
          await db.profiles.add(preview.profile);
          await db.meta.put({ key: META_KEYS.activeProfileId, value: preview.profile.id });
        }
        for (const [key, value] of Object.entries(preview.settings)) await db.settings.put({ key, value });
        if (quarantineRows.length) await db.quarantine.bulkAdd(quarantineRows);
      });
      store.bus.publish({ type: 'cleared' });
      return {
        resumes: preview.resumes.length,
        setAside: quarantineRows.length,
        profile: preview.profile ? 'imported' : 'none',
      };
    }

    // Add as copies: new ids everywhere; photos de-duplicated by content hash.
    const added: ResumeDocument[] = [];
    const outcome: { profile: ImportResult['profile'] } = { profile: 'none' };
    await db.transaction('rw', tables, async () => {
      const assetIdMap = new Map<string, string>();
      for (const p of prepared) {
        const existing = await db.assets.where('sha256').equals(p.sha256).first();
        if (existing) {
          assetIdMap.set(p.source.id, existing.id);
          continue;
        }
        const id = crypto.randomUUID();
        await db.assets.add({
          id,
          mimeType: p.source.mimeType,
          width: p.source.width,
          height: p.source.height,
          bytes: p.blob,
          sha256: p.sha256,
          createdAt: stamp,
        });
        assetIdMap.set(p.source.id, id);
      }
      const remapPhoto = <T extends { basics: { photoAssetId?: string | undefined } }>(d: T): T => {
        const old = d.basics.photoAssetId;
        if (old === undefined) return d;
        return { ...d, basics: { ...d.basics, photoAssetId: assetIdMap.get(old) } };
      };

      const taken = new Set<string>();
      await db.resumes.each((r) => {
        const t: unknown = typeof r === 'object' && r !== null ? Reflect.get(r, 'title') : undefined;
        if (typeof t === 'string') taken.add(t);
      });
      for (const doc of preview.resumes) {
        const title = uniqueTitle(doc.title, taken);
        taken.add(title);
        const copy = remapPhoto(cloneWithNewIds(doc, title, now));
        await db.resumes.add(copy);
        added.push(copy);
      }

      if (preview.profile) {
        const pointer = await db.meta.get(META_KEYS.activeProfileId);
        if (typeof pointer?.value === 'string' && (await db.profiles.get(pointer.value)) !== undefined) {
          outcome.profile = 'kept-existing';
        } else {
          const p = remapPhoto(cloneProfileWithNewIds(preview.profile, now));
          await db.profiles.add(p);
          await db.meta.put({ key: META_KEYS.activeProfileId, value: p.id });
          outcome.profile = 'imported';
        }
      }
      if (quarantineRows.length) await db.quarantine.bulkAdd(quarantineRows);
    });
    for (const d of added) store.bus.publish({ type: 'saved', table: 'resumes', id: d.id, revision: d.revision });
    if (quarantineRows.length || outcome.profile === 'imported') store.bus.publish({ type: 'cleared' });
    return { resumes: added.length, setAside: quarantineRows.length, profile: outcome.profile };
  } catch (e) {
    throw mapStorageError(e);
  }
}

// ── Delete everything ───────────────────────────────────────────────
/**
 * Deletes the whole ApplyMate database (DATABASE_SCHEMA.md §10). Works whether or not this tab has
 * storage open. Other tabs are told first, so they close their connections and stop using storage.
 */
export async function deleteEverything(
  opts: {
    store?: LocalStore | undefined;
    name?: string;
    channelName?: string;
    deps?: DexieDeps | undefined;
  } = {},
): Promise<void> {
  const bus = new ChangeBus(opts.channelName ?? CHANNEL_NAME);
  bus.publish({ type: 'erased' });
  bus.close();
  opts.store?.close();
  clearAllDrafts(); // emergency copies of unsaved edits live outside IndexedDB
  clearIntroSeen(); // so is the "intro seen" flag
  try {
    await new ApplyMateDB(opts.name ?? DB_NAME, opts.deps).delete();
  } catch (e) {
    throw mapStorageError(e);
  }
}
