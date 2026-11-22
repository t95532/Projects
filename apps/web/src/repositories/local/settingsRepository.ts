/**
 * Key-value settings (DATABASE_SCHEMA.md §3.4). Every key has a schema and a default:
 * unknown keys are ignored and invalid stored values fall back to the default.
 * API keys never live here (Phase 7: separate `secrets` table, excluded from backups).
 */
import { z } from 'zod';
import { mapStorageError } from '../errors.ts';
import type { ApplyMateDB } from './db.ts';

const isoOrNull = z.iso.datetime().nullable();

export const SETTINGS = {
  'library.sort': { schema: z.enum(['updated', 'title', 'created']), fallback: 'updated' },
  'backup.lastExportedAt': { schema: isoOrNull, fallback: null },
  'backup.reminderDismissedAt': { schema: isoOrNull, fallback: null },
  'storage.persistRequestedAt': { schema: isoOrNull, fallback: null },
} as const;

export type SettingKey = keyof typeof SETTINGS;
export type SettingValue<K extends SettingKey> = z.infer<(typeof SETTINGS)[K]['schema']>;

export class LocalSettingsRepository {
  constructor(private readonly db: ApplyMateDB) {}

  async get<K extends SettingKey>(key: K): Promise<SettingValue<K>> {
    const def = SETTINGS[key];
    const row = await this.db.settings.get(key);
    const parsed = def.schema.safeParse(row?.value);
    // Safe: the value was validated by SETTINGS[key].schema, and the fallback belongs to the same entry.
    // TypeScript cannot correlate a generic key with its own entry in the SETTINGS map.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    return (parsed.success ? parsed.data : def.fallback) as SettingValue<K>;
  }

  async set<K extends SettingKey>(key: K, value: SettingValue<K>): Promise<void> {
    const checked: unknown = SETTINGS[key].schema.parse(value);
    try {
      await this.db.settings.put({ key, value: checked });
    } catch (e) {
      throw mapStorageError(e);
    }
  }
}
