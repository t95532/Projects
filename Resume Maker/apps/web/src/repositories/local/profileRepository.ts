import { parseProfile, ProfileSchema, describeIssues, type Profile } from '@applymate/resume-schema';
import {
  ConflictError,
  DocumentValidationError,
  mapStorageError,
  NewerDataError,
  RecordQuarantinedError,
} from '../errors.ts';
import type { ProfileRepository } from '../types.ts';
import type { ChangeBus } from './changeBus.ts';
import type { ApplyMateDB } from './db.ts';
import { META_KEYS } from './metaRepository.ts';

/** The single master profile (DATABASE_SCHEMA.md §3.2). Its id is recorded in meta.activeProfileId. */
export class LocalProfileRepository implements ProfileRepository {
  constructor(
    private readonly db: ApplyMateDB,
    private readonly bus: ChangeBus,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async get(): Promise<Profile | undefined> {
    try {
      const pointer = await this.db.meta.get(META_KEYS.activeProfileId);
      const profileId = pointer?.value;
      if (typeof profileId !== 'string') return undefined;
      const raw = await this.db.profiles.get(profileId);
      if (raw === undefined) return undefined;
      const r = parseProfile(raw);
      if (r.ok) return r.value;
      if (r.reason === 'newer-version') throw new NewerDataError();
      await this.db.transaction('rw', this.db.profiles, this.db.quarantine, async () => {
        await this.db.quarantine.add({
          table: 'profiles',
          quarantinedAt: this.now().toISOString(),
          reason: r.issues.join('; '),
          record: raw,
        });
        await this.db.profiles.delete(profileId);
      });
      throw new RecordQuarantinedError();
    } catch (e) {
      throw mapStorageError(e);
    }
  }

  async save(profile: Profile, expectedRevision: number): Promise<Profile> {
    const stamp = this.now().toISOString();
    const record: Profile = {
      ...profile,
      revision: expectedRevision + 1,
      updatedAt: stamp,
      createdAt: expectedRevision === 0 ? stamp : profile.createdAt,
    };
    const v = ProfileSchema.safeParse(record);
    if (!v.success) throw new DocumentValidationError(describeIssues(v.error));
    try {
      await this.db.transaction('rw', this.db.profiles, this.db.meta, async () => {
        const current = await this.db.profiles.get(record.id);
        const rev = current === undefined ? 0 : revisionOf(current);
        if (rev !== expectedRevision) throw new ConflictError(rev);
        await this.db.profiles.put(record);
        await this.db.meta.put({ key: META_KEYS.activeProfileId, value: record.id });
      });
    } catch (e) {
      throw mapStorageError(e);
    }
    this.bus.publish({ type: 'saved', table: 'profiles', id: record.id, revision: record.revision });
    return record;
  }
}

function revisionOf(raw: unknown): number {
  const r = typeof raw === 'object' && raw !== null ? Reflect.get(raw, 'revision') : undefined;
  return typeof r === 'number' ? r : 0;
}
