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
  resumes: LocalResumeRepository;
  profiles: LocalProfileRepository;
  assets: LocalAssetRepository;
  settings: LocalSettingsRepository;
  quarantine: LocalQuarantineRepository;
  install: InstallInfo;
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
};

export async function openLocalStore(opts: OpenOptions = {}): Promise<OpenResult> {
  const db = new ApplyMateDB(opts.name ?? DB_NAME, opts.deps);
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
    const bus = new ChangeBus(opts.channelName ?? CHANNEL_NAME);
    // Another tab upgraded the schema: close so the upgrade can proceed (the UI asks the user to reload).
    db.on('versionchange', () => {
      db.close();
      return false;
    });
    return {
      status: 'ok',
      store: {
        db,
        resumes: new LocalResumeRepository(db, bus, now),
        profiles: new LocalProfileRepository(db, bus, now),
        assets: new LocalAssetRepository(db, now),
        settings: new LocalSettingsRepository(db),
        quarantine: new LocalQuarantineRepository(db, bus),
        install,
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
