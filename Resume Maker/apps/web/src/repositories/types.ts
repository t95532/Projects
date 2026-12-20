/**
 * Repository interfaces — the only way the app reads or writes persistent data
 * (DATABASE_SCHEMA.md §8). v1 implementations live in ./local (Dexie / IndexedDB).
 */
import type { Profile, ResumeDocument, UUID } from '@applymate/resume-schema';

export type ResumeSummary = {
  id: UUID;
  title: string;
  targetRole: string | undefined;
  fullName: string;
  outline?: { labels: string[]; missing: string[] };
  templateId: string;
  createdAt: string;
  updatedAt: string;
  revision: number;
};

export type ResumeList = {
  items: ResumeSummary[];
  /** Records moved to quarantine (corrupted / unparseable), including earlier sessions. */
  quarantined: number;
  /** Records written by a newer app version; left untouched, shown as unavailable. */
  newerVersion: number;
};

export type ChangeEvent =
  | { type: 'saved'; table: 'resumes' | 'profiles'; id: UUID; revision: number }
  | { type: 'deleted'; table: 'resumes' | 'profiles'; id: UUID }
  /** Several records changed at once (restore from backup, quarantine change): reload what you show. */
  | { type: 'cleared' }
  /** "Delete everything": the database was deleted. Other tabs must stop using storage. */
  | { type: 'erased' };

export type Unsubscribe = () => void;

export interface ResumeRepository {
  list(): Promise<ResumeList>;
  /** Migrated + validated. Throws RecordQuarantinedError / NewerDataError; undefined if absent. */
  get(id: UUID): Promise<ResumeDocument | undefined>;
  create(doc: ResumeDocument): Promise<ResumeDocument>;
  /** Optimistic concurrency: throws ConflictError if the stored revision differs. */
  save(doc: ResumeDocument, expectedRevision: number): Promise<ResumeDocument>;
  duplicate(id: UUID, title: string): Promise<ResumeDocument>;
  rename(id: UUID, title: string, expectedRevision: number): Promise<ResumeDocument>;
  delete(id: UUID): Promise<void>;
  subscribe(listener: (e: ChangeEvent) => void): Unsubscribe;
}

export interface ProfileRepository {
  get(): Promise<Profile | undefined>;
  /** expectedRevision 0 creates the profile. */
  save(profile: Profile, expectedRevision: number): Promise<Profile>;
}

export type AssetInput = { bytes: Blob; mimeType: 'image/jpeg' | 'image/png'; width: number; height: number };
export type AssetRecord = AssetInput & { id: UUID; createdAt: string; sha256: string };

export interface AssetRepository {
  /** Stores (or reuses an identical) asset and returns its id. */
  put(input: AssetInput): Promise<UUID>;
  get(id: UUID): Promise<AssetRecord | undefined>;
  /** Deletes assets referenced by no resume and no profile. Returns the number deleted. */
  collectGarbage(): Promise<number>;
}
