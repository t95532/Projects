// @vitest-environment node
/**
 * Backup, restore and delete-everything against a real IndexedDB implementation (fake-indexeddb).
 * DATABASE_SCHEMA.md §12: backup round-trip, invalid backups write nothing, replace rolls back on failure,
 * delete everything removes the database.
 */
import { createResume, newId, type Profile, type ResumeDocument } from '@applymate/resume-schema';
import { allFixtures } from '@applymate/resume-schema/fixtures';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { shouldRemindBackup } from '../../features/data/backupActions.ts';
import { bytesToBase64, hasImageSignature, parseBackupText, type ImportPreview } from '../backup.ts';
import type { ChangeEvent } from '../types.ts';
import { applyImport, buildBackup, deleteEverything, exportBackup } from './dataAdmin.ts';
import { writeDraft } from './draftStore.ts';
import { openLocalStore, openTemporaryStore, type LocalStore } from './store.ts';

let seq = 0;
let deps: { indexedDB: IDBFactory; IDBKeyRange: typeof IDBKeyRange };
const opened: LocalStore[] = [];

async function open(name = `admin-${++seq}`, channelName = `admin-chan-${seq}`): Promise<LocalStore> {
  const r = await openLocalStore({ name, channelName, deps });
  if (r.status !== 'ok') throw new Error(`open failed: ${r.status}`);
  opened.push(r.store);
  return r.store;
}

const PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]);
const photo = () => ({
  bytes: new Blob([PNG], { type: 'image/png' }),
  mimeType: 'image/png' as const,
  width: 10,
  height: 10,
});

function profileWith(name: string): Profile {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    id: newId(),
    basics: { fullName: name, links: [] },
    sections: [],
    revision: 1,
    createdAt: now,
    updatedAt: now,
  };
}

/** A store with two resumes (one with a photo), a profile, a setting and one quarantined record. */
async function seeded(): Promise<LocalStore> {
  const s = await open();
  const photoId = await s.assets.put(photo());
  const a = structuredClone(allFixtures.shortFresher);
  await s.resumes.create({ ...a, id: newId(), basics: { ...a.basics, photoAssetId: photoId } });
  await s.resumes.create(createResume({ title: 'Backend Engineer' }));
  await s.profiles.save(profileWith('Asha Rao'), 0);
  await s.settings.set('library.sort', 'title');
  await s.db.quarantine.add({
    table: 'resumes',
    quarantinedAt: new Date().toISOString(),
    reason: 'Damaged: test',
    record: { id: 'x', title: 42 },
  });
  return s;
}

async function previewOf(s: LocalStore): Promise<ImportPreview> {
  const { json } = await exportBackup(s);
  const r = parseBackupText(json);
  if (!r.ok) throw new Error(r.message);
  return r.preview;
}

async function resumesOf(s: LocalStore): Promise<ResumeDocument[]> {
  const list = await s.resumes.list();
  const docs = await Promise.all(list.items.map((i) => s.resumes.get(i.id)));
  return docs.filter((d): d is ResumeDocument => d !== undefined).toSorted((x, y) => x.title.localeCompare(y.title));
}

beforeEach(() => {
  deps = { indexedDB: new IDBFactory(), IDBKeyRange };
});
afterEach(() => {
  for (const s of opened.splice(0)) s.close();
});

describe('export', () => {
  it('contains every resume, the profile, referenced photos, portable settings and set-aside records', async () => {
    const s = await seeded();
    const { json, counts } = await exportBackup(s, new Date('2026-11-22T10:00:00Z'));
    const file: unknown = JSON.parse(json);
    expect(file).toMatchObject({
      format: 'applymate-backup',
      formatVersion: 1,
      exportedAt: '2026-11-22T10:00:00.000Z',
    });
    expect(counts).toEqual({ resumes: 2, setAside: 1 });
    const preview = await previewOf(s);
    expect(preview.resumes).toHaveLength(2);
    expect(preview.profile?.basics.fullName).toBe('Asha Rao');
    expect(preview.assets).toHaveLength(1);
    expect(preview.settings).toEqual({ 'library.sort': 'title' });
    expect(preview.setAside).toHaveLength(1);
    // Device state does not travel; the export time is recorded.
    expect(json).not.toContain('persistRequestedAt');
    expect(json).not.toContain(s.install.installId);
    expect(await s.settings.get('backup.lastExportedAt')).not.toBeNull();
  });
});

describe('restore: replace everything', () => {
  it('round-trips exactly into an empty browser (resumes, profile, photo bytes, settings, set-aside)', async () => {
    const source = await seeded();
    const preview = await previewOf(source);
    const target = await open();
    const result = await applyImport(target, preview, 'replace-all');
    expect(result).toEqual({ resumes: 2, setAside: 1, profile: 'imported' });

    expect(await resumesOf(target)).toEqual(await resumesOf(source));
    expect((await target.profiles.get())?.basics.fullName).toBe('Asha Rao');
    expect(await target.settings.get('library.sort')).toBe('title');
    expect(await target.quarantine.list('resumes')).toHaveLength(1);
    const withPhoto = (await resumesOf(target)).find((d) => d.basics.photoAssetId);
    const asset = await target.assets.get(withPhoto?.basics.photoAssetId ?? '');
    expect(new Uint8Array(await (asset?.bytes ?? new Blob()).arrayBuffer())).toEqual(PNG);
  });

  it('replaces existing data and tells other tabs to reload', async () => {
    const preview = await previewOf(await seeded());
    const target = await open();
    await target.resumes.create(createResume({ title: 'Will be replaced' }));
    const events: ChangeEvent[] = [];
    target.bus.subscribe((e) => events.push(e));
    await applyImport(target, preview, 'replace-all');
    expect((await resumesOf(target)).map((d) => d.title)).not.toContain('Will be replaced');
    expect(events).toContainEqual({ type: 'cleared' });
  });

  it('rolls everything back if writing fails part-way', async () => {
    const preview = await previewOf(await seeded());
    const target = await open();
    await target.resumes.create(createResume({ title: 'Keep me' }));
    vi.spyOn(target.db.resumes, 'bulkAdd').mockRejectedValueOnce(new Error('disk error'));
    await expect(applyImport(target, preview, 'replace-all')).rejects.toThrow('disk error');
    expect((await resumesOf(target)).map((d) => d.title)).toEqual(['Keep me']);
  });
});

describe('restore: add as copies', () => {
  it('adds with new ids, renames clashing titles and de-duplicates photos', async () => {
    const source = await seeded();
    const preview = await previewOf(source);
    // Import into the same browser twice.
    await applyImport(source, preview, 'add-copies');
    await applyImport(source, preview, 'add-copies');
    const titles = (await resumesOf(source)).map((d) => d.title);
    expect(titles).toHaveLength(6);
    expect(titles.filter((t) => t.startsWith('Backend Engineer'))).toEqual([
      'Backend Engineer',
      'Backend Engineer (imported 2)',
      'Backend Engineer (imported)',
    ]);
    expect(new Set((await resumesOf(source)).map((d) => d.id)).size).toBe(6);
    expect(await source.db.assets.count()).toBe(1); // identical photo stored once
    const photoIds = new Set(
      (await resumesOf(source)).flatMap((d) => (d.basics.photoAssetId ? [d.basics.photoAssetId] : [])),
    );
    expect(photoIds.size).toBe(1);
  });

  it('keeps an existing profile instead of overwriting it', async () => {
    const preview = await previewOf(await seeded());
    const target = await open();
    await target.profiles.save(profileWith('Already here'), 0);
    const r = await applyImport(target, preview, 'add-copies');
    expect(r.profile).toBe('kept-existing');
    expect((await target.profiles.get())?.basics.fullName).toBe('Already here');
  });
});

const valid = () => buildBackup({ resumes: [structuredClone(allFixtures.shortFresher)] });

describe('photos in backup files (Phase 8 security review)', () => {
  it('a photo whose data is not the image type it claims is skipped, and the user is told', async () => {
    const s = await seeded();
    const { json } = await exportBackup(s);
    const data = z
      .looseObject({ assets: z.array(z.looseObject({ mimeType: z.string(), dataBase64: z.string() })) })
      .parse(JSON.parse(json));
    expect(data.assets).toHaveLength(1);
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    data.assets.push({ ...data.assets[0]!, dataBase64: bytesToBase64(svg) });
    const parsed = parseBackupText(JSON.stringify(data));
    if (!parsed.ok) throw new Error(parsed.message);
    expect(parsed.preview.assets).toHaveLength(1); // the genuine PNG only
    expect(parsed.preview.problems).toContain('1 photo could not be read and will be skipped.');
  });

  it('recognises real PNG and JPEG signatures only', () => {
    expect(hasImageSignature(bytesToBase64(PNG), 'image/png')).toBe(true);
    expect(hasImageSignature(bytesToBase64(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0])), 'image/jpeg')).toBe(true);
    expect(hasImageSignature(bytesToBase64(PNG), 'image/jpeg')).toBe(false);
    expect(hasImageSignature('', 'image/png')).toBe(false);
  });
});

describe('reading backup files', () => {
  it.each([
    ['not JSON', '{oops', 'not valid JSON'],
    ['another app’s file', JSON.stringify({ format: 'something-else' }), 'not a ProgressMiles backup'],
    ['a newer format', JSON.stringify({ ...valid(), formatVersion: 2 }), 'newer version'],
    ['a damaged envelope', JSON.stringify({ ...valid(), resumes: 'nope' }), 'damaged'],
  ])('rejects %s, and nothing is written', async (_name, text, message) => {
    const target = await open();
    expect(parseBackupText(text)).toEqual({ ok: false, message: expect.stringContaining(message) });
    expect(await target.db.resumes.count()).toBe(0);
  });

  it('sets aside damaged and newer-version records instead of dropping them, and never shows their content', async () => {
    const file = valid();
    const damaged = { ...structuredClone(allFixtures.shortFresher), id: newId(), title: 'Damaged one', revision: 'x' };
    const newer = { ...structuredClone(allFixtures.shortFresher), id: newId(), schemaVersion: 99 };
    const r = parseBackupText(JSON.stringify({ ...file, resumes: [...file.resumes, damaged, newer] }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.preview.resumes).toHaveLength(1);
    expect(r.preview.setAside.map((s) => s.reason)).toEqual([
      expect.stringContaining('Damaged'),
      'Saved by a newer version of ProgressMiles.',
    ]);
    expect(r.preview.problems[0]).toMatch(/^“Damaged one”: Damaged/);
    expect(r.preview.problems.join(' ')).not.toContain(allFixtures.shortFresher.basics.fullName);

    const target = await open();
    const result = await applyImport(target, r.preview, 'add-copies');
    expect(result.setAside).toBe(2);
    expect(await target.quarantine.list('resumes')).toHaveLength(2);
  });
});

describe('delete everything', () => {
  it('deletes the whole database and tells other tabs', async () => {
    const s = await seeded();
    const otherTab = await open(s.location.name, s.location.channelName);
    const events: ChangeEvent[] = [];
    otherTab.bus.subscribe((e) => events.push(e));
    const items = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      get length() {
        return items.size;
      },
      key: (i: number) => [...items.keys()][i] ?? null,
      getItem: (k: string) => items.get(k) ?? null,
      setItem: (k: string, v: string) => void items.set(k, v),
      removeItem: (k: string) => void items.delete(k),
      clear: () => items.clear(),
    });
    writeDraft('some-resume-id', 1, structuredClone(allFixtures.shortFresher));
    localStorage.setItem('unrelated-key', 'kept');
    localStorage.setItem('applymate.introSeen', '1');
    await deleteEverything({ store: s, ...s.location });
    expect((await deps.indexedDB.databases()).map((d) => d.name)).not.toContain(s.location.name);
    // Emergency copies of unsaved edits and the "intro seen" flag live outside IndexedDB and are removed too; other
    // keys are untouched.
    expect(localStorage.getItem('applymate.draft:some-resume-id')).toBeNull();
    expect(localStorage.getItem('applymate.introSeen')).toBeNull();
    expect(localStorage.getItem('unrelated-key')).toBe('kept');
    vi.unstubAllGlobals();
    await vi.waitFor(() => expect(events).toContainEqual({ type: 'erased' }));
  });

  it('works when storage was never opened in this tab', async () => {
    const s = await seeded();
    const { name, channelName } = s.location;
    s.close();
    await deleteEverything({ name, channelName, deps });
    expect((await deps.indexedDB.databases()).map((d) => d.name)).not.toContain(name);
  });
});

describe('temporary mode', () => {
  it('opens an in-memory store that works like the real one, separate from other tabs', async () => {
    const a = await openTemporaryStore();
    const b = await openTemporaryStore();
    if (a.status !== 'ok' || b.status !== 'ok') throw new Error('temporary store did not open');
    opened.push(a.store, b.store);
    expect(a.store.temporary).toBe(true);
    await a.store.resumes.create(createResume({ title: 'Only in memory' }));
    expect((await a.store.resumes.list()).items).toHaveLength(1);
    expect((await b.store.resumes.list()).items).toHaveLength(0);
    expect(a.store.location.channelName).not.toBe(b.store.location.channelName);
  });
});

describe('backup reminder rule', () => {
  const day = 24 * 60 * 60 * 1000;
  const now = new Date('2026-11-22T00:00:00Z');
  const ago = (days: number) => new Date(now.getTime() - days * day).toISOString();

  it.each([
    ['no resumes yet', { latestChangeAt: undefined, lastExportedAt: null, firstUseAt: ago(90) }, false],
    [
      'new user, never backed up, first use 5 days ago',
      { latestChangeAt: ago(1), lastExportedAt: null, firstUseAt: ago(5) },
      false,
    ],
    [
      'never backed up, first use 31 days ago',
      { latestChangeAt: ago(1), lastExportedAt: null, firstUseAt: ago(31) },
      true,
    ],
    [
      'backup 40 days ago, changes since',
      { latestChangeAt: ago(2), lastExportedAt: ago(40), firstUseAt: ago(90) },
      true,
    ],
    [
      'backup 40 days ago, no changes since',
      { latestChangeAt: ago(45), lastExportedAt: ago(40), firstUseAt: ago(90) },
      false,
    ],
    [
      'backup 10 days ago, changes since',
      { latestChangeAt: ago(2), lastExportedAt: ago(10), firstUseAt: ago(90) },
      false,
    ],
  ])('%s → %s', (_name, input, expected) => {
    expect(shouldRemindBackup({ now, dismissedAt: null, ...input })).toBe(expected);
  });

  it('stays quiet for 30 days after "Remind me in 30 days"', () => {
    const base = { now, latestChangeAt: ago(1), lastExportedAt: ago(60), firstUseAt: ago(90) };
    expect(shouldRemindBackup({ ...base, dismissedAt: ago(10) })).toBe(false);
    expect(shouldRemindBackup({ ...base, dismissedAt: ago(31) })).toBe(true);
  });
});
