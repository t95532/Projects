// @vitest-environment node
/**
 * Database version 2 (DATABASE_SCHEMA.md §7) only adds the `secrets` table planned for Phase 7.
 * Existing data must survive the upgrade, and nothing in that table may ever reach a backup.
 */
import { newId } from '@applymate/resume-schema';
import { allFixtures } from '@applymate/resume-schema/fixtures';
import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { exportBackup } from './dataAdmin.ts';
import { DB_SCHEMA_VERSION } from './db.ts';
import { openLocalStore } from './store.ts';

const V1_TABLES = {
  resumes: 'id, updatedAt',
  profiles: 'id',
  assets: 'id, createdAt, sha256',
  settings: 'key',
  meta: 'key',
  quarantine: '++qid, table, quarantinedAt',
};

describe('database version 2', () => {
  it('a version 1 database opens with all its resumes, and gains an empty secrets table', async () => {
    const deps = { indexedDB: new IDBFactory(), IDBKeyRange };
    const v1 = new Dexie('v1-upgrade', deps);
    v1.version(1).stores(V1_TABLES);
    const doc = { ...structuredClone(allFixtures.shortFresher), id: newId() };
    await v1.table('resumes').put(doc);
    v1.close();

    const r = await openLocalStore({ name: 'v1-upgrade', channelName: 'v1-upgrade', deps });
    if (r.status !== 'ok') throw new Error(r.status);
    expect(DB_SCHEMA_VERSION).toBe(2);
    expect((await r.store.resumes.get(doc.id))?.basics.fullName).toBe(doc.basics.fullName);
    expect(await r.store.db.secrets.count()).toBe(0);

    // Whatever is in the secrets table never reaches a backup.
    await r.store.db.secrets.put({ key: 'ai.apiKey:https://ai.example.com', value: 'sk-never-exported' });
    const { json } = await exportBackup(r.store);
    expect(json).not.toContain('sk-never-exported');
    r.store.close();
  });
});
