/**
 * IndexedDB schema via Dexie (DATABASE_SCHEMA.md §2–3).
 * Rows are typed `unknown` where they hold user documents: everything read back is untrusted
 * and goes through migrate + Zod validation in the repositories.
 */
import { Dexie, type Table } from 'dexie';
import type { AssetRecord } from '../types.ts';

export const DB_NAME = 'applymate';
/** Dexie schema version this app understands (DATABASE_SCHEMA.md §7). */
export const DB_SCHEMA_VERSION = 1;

export type QuarantineRecord = {
  qid?: number;
  table: 'resumes' | 'profiles' | 'settings';
  quarantinedAt: string;
  /** Paths and messages only — never values. */
  reason: string;
  record: unknown;
};
export type KeyValue = { key: string; value: unknown };

export type DexieDeps = { indexedDB: IDBFactory; IDBKeyRange: typeof IDBKeyRange };

export class ApplyMateDB extends Dexie {
  declare resumes: Table<unknown, string>;
  declare profiles: Table<unknown, string>;
  declare assets: Table<AssetRecord, string>;
  declare settings: Table<KeyValue, string>;
  declare meta: Table<KeyValue, string>;
  declare quarantine: Table<QuarantineRecord, number>;

  /** `deps` lets tests (and temporary mode) supply an in-memory IndexedDB implementation. */
  constructor(name = DB_NAME, deps?: DexieDeps) {
    super(name, deps ? { indexedDB: deps.indexedDB, IDBKeyRange: deps.IDBKeyRange } : {});
    this.version(DB_SCHEMA_VERSION).stores({
      resumes: 'id, updatedAt',
      profiles: 'id',
      assets: 'id, createdAt, sha256',
      settings: 'key',
      meta: 'key',
      quarantine: '++qid, table, quarantinedAt',
    });
  }
}
