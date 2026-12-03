// @vitest-environment node
/**
 * Storage layer integration tests against a real IndexedDB implementation (fake-indexeddb, in memory).
 * Covers DATABASE_SCHEMA.md §12 integration rows.
 */
import { createResume, type ResumeDocument } from '@applymate/resume-schema';
import { allFixtures } from '@applymate/resume-schema/fixtures';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ConflictError,
  DocumentTooLargeError,
  DocumentValidationError,
  NewerDataError,
  RecordNotFoundError,
  RecordQuarantinedError,
  StorageFullError,
} from '../errors.ts';
import type { ChangeEvent } from '../types.ts';
import { ApplyMateDB } from './db.ts';
import { openLocalStore, type LocalStore } from './store.ts';

let seq = 0;
let deps: { indexedDB: IDBFactory; IDBKeyRange: typeof IDBKeyRange };
let store: LocalStore;
let clock: number;
const now = () => new Date(clock);

async function open(name = `test-${++seq}`, channelName = `chan-${seq}`): Promise<LocalStore> {
  const r = await openLocalStore({ name, channelName, deps, now });
  if (r.status !== 'ok') throw new Error(`open failed: ${r.status}`);
  return r.store;
}

const fixture = (): ResumeDocument => structuredClone(allFixtures.shortFresher);

beforeEach(async () => {
  deps = { indexedDB: new IDBFactory(), IDBKeyRange };
  clock = Date.parse('2026-11-22T10:00:00.000Z');
  store = await open();
});
afterEach(() => store.close());

describe('open', () => {
  it('creates install info once and keeps it stable across reopen', async () => {
    const name = `stable-${seq}`;
    const a = await open(name);
    const first = a.install;
    a.close();
    const b = await open(name);
    expect(b.install).toEqual(first);
    expect(first.installId).toMatch(/^[0-9a-f-]{36}$/);
    b.close();
  });

  it('reports newer-version when the database was created by a newer app (Dexie VersionError)', async () => {
    const name = `newer-${seq}`;
    const future = new ApplyMateDB(name, deps);
    // A future app version: same tables plus a new one, at a higher schema version.
    future.version(5).stores({ secrets: 'key' });
    await future.open();
    future.close();
    const r = await openLocalStore({ name, deps });
    expect(r.status).toBe('newer-version');
  });
});

describe('resumes: create / get / list', () => {
  it('create stores revision 1 with fresh timestamps; get returns the validated document', async () => {
    const created = await store.resumes.create(fixture());
    expect(created.revision).toBe(1);
    expect(created.createdAt).toBe('2026-11-22T10:00:00.000Z');
    expect(await store.resumes.get(created.id)).toEqual(created);
  });

  it('get returns undefined for a missing id', async () => {
    expect(await store.resumes.get('does-not-exist')).toBeUndefined();
  });

  it('list returns summaries newest first', async () => {
    const a = await store.resumes.create(createResume({ title: 'Older' }));
    clock += 60_000;
    const b = await store.resumes.create(createResume({ title: 'Newer' }));
    const { items, quarantined, newerVersion } = await store.resumes.list();
    expect(items.map((i) => i.id)).toEqual([b.id, a.id]);
    expect(items[0]).toMatchObject({ title: 'Newer', revision: 1, fullName: '' });
    expect(quarantined).toBe(0);
    expect(newerVersion).toBe(0);
  });

  it('refuses to write invalid documents (nothing is stored)', async () => {
    const bad = { ...fixture(), revision: 1, templateId: 'has spaces!' };
    await expect(store.resumes.create(bad)).rejects.toThrow(DocumentValidationError);
    expect((await store.resumes.list()).items).toHaveLength(0);
  });

  it('refuses documents over 1 MB', async () => {
    const big = fixture();
    big.sections = Array.from({ length: 30 }, (_, i) => ({
      id: `s${i}`,
      kind: 'custom' as const,
      visible: true,
      title: 'x',
      items: Array.from({ length: 50 }, (_item, j) => ({
        id: `i${i}-${j}`,
        bullets: Array.from({ length: 4 }, (_bullet, k) => ({
          id: `b${i}-${j}-${k}`,
          origin: 'user' as const,
          content: [{ type: 'text' as const, text: 'x'.repeat(1000) }],
        })),
      })),
    }));
    await expect(store.resumes.create(big)).rejects.toThrow(DocumentTooLargeError);
  });
});

describe('resumes: save with optimistic concurrency', () => {
  it('increments revision and updatedAt', async () => {
    const doc = await store.resumes.create(fixture());
    clock += 5_000;
    const saved = await store.resumes.save({ ...doc, title: 'Changed' }, doc.revision);
    expect(saved).toMatchObject({ revision: 2, title: 'Changed', updatedAt: '2026-11-22T10:00:05.000Z' });
    expect((await store.resumes.get(doc.id))?.title).toBe('Changed');
  });

  it('rejects a stale write with ConflictError and keeps the newer data', async () => {
    const doc = await store.resumes.create(fixture());
    await store.resumes.save({ ...doc, title: 'Tab A' }, 1); // now revision 2
    const err = await store.resumes.save({ ...doc, title: 'Tab B (stale)' }, 1).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ConflictError);
    expect(err).toHaveProperty('currentRevision', 2);
    expect((await store.resumes.get(doc.id))?.title).toBe('Tab A');
  });

  it('saving a deleted resume throws RecordNotFoundError (no resurrection)', async () => {
    const doc = await store.resumes.create(fixture());
    await store.resumes.delete(doc.id);
    await expect(store.resumes.save(doc, 1)).rejects.toThrow(RecordNotFoundError);
    expect(await store.resumes.get(doc.id)).toBeUndefined();
  });

  it('concurrent saves with the same expected revision: exactly one wins', async () => {
    const doc = await store.resumes.create(fixture());
    const results = await Promise.allSettled([
      store.resumes.save({ ...doc, title: 'one' }, 1),
      store.resumes.save({ ...doc, title: 'two' }, 1),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.find((r) => r.status === 'rejected');
    expect(rejected?.status === 'rejected' && rejected.reason).toBeInstanceOf(ConflictError);
  });
});

describe('resumes: duplicate, rename, delete', () => {
  it('duplicate creates an independent copy with new ids', async () => {
    const doc = await store.resumes.create(fixture());
    const copy = await store.resumes.duplicate(doc.id, 'Copy of resume');
    expect(copy.id).not.toBe(doc.id);
    expect(copy.revision).toBe(1);
    expect(copy.sections.map((s) => s.id)).not.toEqual(doc.sections.map((s) => s.id));
    await store.resumes.save({ ...copy, title: 'Edited copy' }, 1);
    expect((await store.resumes.get(doc.id))?.title).toBe(doc.title);
  });

  it('rename changes only the title and bumps revision', async () => {
    const doc = await store.resumes.create(fixture());
    const renamed = await store.resumes.rename(doc.id, 'New title', 1);
    expect(renamed).toMatchObject({ title: 'New title', revision: 2 });
    expect(renamed.sections).toEqual(doc.sections);
  });

  it('delete removes the resume and garbage-collects its unreferenced photo only', async () => {
    const photo = await store.assets.put({
      bytes: new Blob([new Uint8Array([1, 2, 3])]),
      mimeType: 'image/png',
      width: 1,
      height: 1,
    });
    const shared = await store.assets.put({
      bytes: new Blob([new Uint8Array([9, 9])]),
      mimeType: 'image/png',
      width: 1,
      height: 1,
    });
    const a = await store.resumes.create({ ...fixture(), basics: { ...fixture().basics, photoAssetId: photo } });
    const b = await store.resumes.create({
      ...fixture(),
      id: 'other-resume',
      basics: { ...fixture().basics, photoAssetId: shared },
    });
    await store.resumes.create({
      ...fixture(),
      id: 'third-resume',
      basics: { ...fixture().basics, photoAssetId: shared },
    });

    await store.resumes.delete(a.id);
    expect(await store.assets.get(photo)).toBeUndefined();
    await store.resumes.delete(b.id);
    expect(await store.assets.get(shared)).toBeDefined(); // still used by third-resume
  });
});

describe('quarantine (never lose data silently)', () => {
  it('a corrupted record is moved to quarantine on list, with path-only reasons', async () => {
    const good = await store.resumes.create(fixture());
    await store.db.resumes.put({ ...fixture(), id: 'corrupt', basics: { fullName: 'PRIVATE NAME', links: 'oops' } });
    const list = await store.resumes.list();
    expect(list.items.map((i) => i.id)).toEqual([good.id]);
    expect(list.quarantined).toBe(1);
    const [q] = await store.db.quarantine.toArray();
    expect(q).toMatchObject({ table: 'resumes', record: { id: 'corrupt' } });
    expect(q?.reason).toContain('basics.links');
    expect(q?.reason).not.toContain('PRIVATE NAME');
    expect(await store.db.resumes.get('corrupt')).toBeUndefined();
  });

  it('get on a corrupted record quarantines it and throws RecordQuarantinedError', async () => {
    await store.db.resumes.put({ id: 'bad', schemaVersion: 1, title: 42 });
    await expect(store.resumes.get('bad')).rejects.toThrow(RecordQuarantinedError);
    expect(await store.db.quarantine.count()).toBe(1);
  });

  it('records from a newer app version are left untouched and counted, not quarantined', async () => {
    await store.db.resumes.put({ ...fixture(), id: 'future', schemaVersion: 99 });
    const list = await store.resumes.list();
    expect(list).toMatchObject({ newerVersion: 1, quarantined: 0 });
    await expect(store.resumes.get('future')).rejects.toThrow(NewerDataError);
    expect(await store.db.resumes.get('future')).toBeDefined();
  });
});

describe('change notifications', () => {
  it('publishes saved/deleted events to this tab and to other tabs (IDs and revisions only)', async () => {
    const name = `shared-${seq}`;
    const channelName = `chan-shared-${seq}`;
    const tabA = await open(name, channelName);
    const tabB = await open(name, channelName);
    const seenA: ChangeEvent[] = [];
    const seenB: ChangeEvent[] = [];
    tabA.resumes.subscribe((e) => seenA.push(e));
    tabB.resumes.subscribe((e) => seenB.push(e));

    const doc = await tabA.resumes.create(fixture());
    await tabA.resumes.delete(doc.id);
    await vi.waitFor(() => expect(seenB).toHaveLength(2));

    const expected = [
      { type: 'saved', table: 'resumes', id: doc.id, revision: 1 },
      { type: 'deleted', table: 'resumes', id: doc.id },
    ];
    expect(seenA).toEqual(expected);
    expect(seenB).toEqual(expected);
    expect(JSON.stringify(seenB)).not.toContain(doc.basics.fullName);
    tabA.close();
    tabB.close();
  });
});

describe('assets', () => {
  it('deduplicates identical photos by SHA-256', async () => {
    const bytes = new Uint8Array([7, 7, 7]);
    const a = await store.assets.put({ bytes: new Blob([bytes]), mimeType: 'image/jpeg', width: 2, height: 2 });
    const b = await store.assets.put({ bytes: new Blob([bytes]), mimeType: 'image/jpeg', width: 2, height: 2 });
    expect(a).toBe(b);
    expect(await store.db.assets.count()).toBe(1);
  });

  it('rejects photos over 2 MB', async () => {
    const big = new Blob([new Uint8Array(2_000_001)]);
    await expect(store.assets.put({ bytes: big, mimeType: 'image/png', width: 1, height: 1 })).rejects.toThrow(
      RangeError,
    );
  });

  it('collectGarbage removes only unreferenced assets', async () => {
    const used = await store.assets.put({
      bytes: new Blob([new Uint8Array([1])]),
      mimeType: 'image/png',
      width: 1,
      height: 1,
    });
    await store.assets.put({ bytes: new Blob([new Uint8Array([2])]), mimeType: 'image/png', width: 1, height: 1 });
    await store.resumes.create({ ...fixture(), basics: { ...fixture().basics, photoAssetId: used } });
    expect(await store.assets.collectGarbage()).toBe(1);
    expect(await store.assets.get(used)).toBeDefined();
  });
});

describe('profile', () => {
  it('creates with expectedRevision 0, then enforces revisions', async () => {
    expect(await store.profiles.get()).toBeUndefined();
    const base = {
      schemaVersion: 1 as const,
      id: 'profile-1',
      basics: { fullName: 'Asha', links: [] },
      sections: [],
      revision: 1,
      createdAt: now().toISOString(),
      updatedAt: now().toISOString(),
    };
    const created = await store.profiles.save(base, 0);
    expect(created.revision).toBe(1);
    expect(await store.profiles.get()).toEqual(created);
    await expect(store.profiles.save(created, 0)).rejects.toThrow(ConflictError);
    expect((await store.profiles.save({ ...created, basics: { fullName: 'Asha Rao', links: [] } }, 1)).revision).toBe(
      2,
    );
  });
});

describe('settings', () => {
  it('returns defaults, stores valid values, ignores invalid stored values', async () => {
    expect(await store.settings.get('library.sort')).toBe('updated');
    await store.settings.set('library.sort', 'title');
    expect(await store.settings.get('library.sort')).toBe('title');
    await store.db.settings.put({ key: 'library.sort', value: 'not-a-sort' });
    expect(await store.settings.get('library.sort')).toBe('updated');
  });

  it('refuses to store invalid values', async () => {
    await expect(store.settings.set('backup.lastExportedAt', 'yesterday')).rejects.toThrow(/Invalid ISO datetime/);
  });
});

describe('storage errors are mapped to typed errors', () => {
  it('QuotaExceededError → StorageFullError', async () => {
    const doc = await store.resumes.create(fixture());
    const quota = Object.assign(new Error('quota'), { name: 'QuotaExceededError' });
    const spy = vi.spyOn(store.db.resumes, 'put').mockRejectedValueOnce(quota);
    await expect(store.resumes.save(doc, 1)).rejects.toThrow(StorageFullError);
    spy.mockRestore();
    expect((await store.resumes.get(doc.id))?.revision).toBe(1);
  });
});
