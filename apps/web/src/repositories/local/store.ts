/**
 * Opens the local database and wires all repositories. The only entry point the app uses.
 */
import { mapStorageError, NewerDataError, StorageUnavailableError } from '../errors.ts';
import { LocalAssetRepository } from './assetRepository.ts';
import { ChangeBus, CHANNEL_NAME } from './changeBus.ts';
import { ApplyMateDB, DB_NAME, DB_SCHEMA_VERSION, type DexieDeps } from './db.ts';
import { ensureInstallInfo, type InstallInfo } from './metaRepository.ts';
import { LocalProfileRepository } from './profileRepository.ts';
import { LocalQuarantineRepository } from './quarantineRepository.ts';
import { LocalResumeRepository } from './resumeRepository.ts';
import { LocalSettingsRepository } from './settingsRepository.ts';

export type LocalStore = {
  db: ApplyMateDB;
  bus: ChangeBus;
  resumes: LocalResumeRepository;
  profiles: LocalProfileRepository;
  assets: LocalAssetRepository;
  settings: LocalSettingsRepository;
  quarantine: LocalQuarantineRepository;
  install: InstallInfo;
  /** How this store was opened (used by "Delete everything"). */
  location: { name: string; channelName: string; deps?: DexieDeps | undefined };
  /** True in temporary mode: data lives in memory and is lost when the tab closes. */
  temporary: boolean;
  close(): void;
};

export type OpenResult =
  | { status: 'ok'; store: LocalStore }
  | { status: 'unavailable'; error: StorageUnavailableError }
  | { status: 'newer-version'; error: NewerDataError };

export type OpenOptions = {
  name?: string;
  channelName?: string;
  deps?: DexieDeps;
  now?: () => Date;
  temporary?: boolean;
};

export async function openLocalStore(opts: OpenOptions = {}): Promise<OpenResult> {
  const name = opts.name ?? DB_NAME;
  const channelName = opts.channelName ?? CHANNEL_NAME;
  const db = new ApplyMateDB(name, opts.deps);
  const now = opts.now ?? (() => new Date());
  try {
    await db.open();
    // Dexie 4 opens a database created by a NEWER app version instead of failing, so check explicitly.
    // Dexie stores version N as native IndexedDB version N * 10.
    if (db.backendDB().version / 10 > DB_SCHEMA_VERSION) {
      db.close();
      return { status: 'newer-version', error: new NewerDataError() };
    }
    const install = await ensureInstallInfo(db, now);
    const bus = new ChangeBus(channelName);
    // Another tab upgraded or deleted the database: close so that can proceed.
    db.on('versionchange', () => {
      db.close();
      return false;
    });
    return {
      status: 'ok',
      store: {
        db,
        bus,
        resumes: new LocalResumeRepository(db, bus, now),
        profiles: new LocalProfileRepository(db, bus, now),
        assets: new LocalAssetRepository(db, now),
        settings: new LocalSettingsRepository(db),
        quarantine: new LocalQuarantineRepository(db, bus),
        install,
        location: { name, channelName, deps: opts.deps },
        temporary: opts.temporary ?? false,
        close: () => {
          bus.close();
          db.close();
        },
      },
    };
  } catch (e) {
    db.close();
    const mapped = mapStorageError(e);
    if (mapped instanceof NewerDataError) return { status: 'newer-version', error: mapped };
    return {
      status: 'unavailable',
      error: mapped instanceof StorageUnavailableError ? mapped : new StorageUnavailableError(),
    };
  }
}

/**
 * Temporary mode (DATABASE_SCHEMA.md §6, §14.2): when the browser does not allow IndexedDB, the same
 * repositories run on an in-memory IndexedDB (fake-indexeddb, loaded only in this case). Data is lost
 * when the tab closes. A per-tab channel keeps other tabs (with their own, separate memory) out of it.
 */
export async function openTemporaryStore(): Promise<OpenResult> {
  const { IDBFactory, IDBKeyRange } = await import('fake-indexeddb');
  return openLocalStore({
    deps: { indexedDB: new IDBFactory(), IDBKeyRange },
    channelName: `${CHANNEL_NAME}-temporary-${crypto.randomUUID()}`,
    temporary: true,
  });
}
