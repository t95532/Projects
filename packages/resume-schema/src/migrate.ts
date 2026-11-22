/**
 * Document migrations + validation (DATABASE_SCHEMA.md §4).
 *
 * Every record read from storage or a backup goes through `parse*`: migrate to the current
 * `schemaVersion` with pure, append-only functions, then validate strictly with Zod.
 * Issues report field paths and messages only — never field values (privacy).
 */
import type { z } from 'zod';
import { ProfileSchema, RESUME_SCHEMA_VERSION, ResumeDocumentSchema } from './schema.ts';
import type { Profile, ResumeDocument } from './types.ts';

type RawRecord = Record<string, unknown>;
/** Migrates a record from version N to N+1. Must be pure and total for valid version-N input. */
type Migration = (doc: RawRecord) => RawRecord;

/**
 * Keyed by the version they migrate FROM. Append-only: never edit or delete an existing entry.
 * v1 is the first version, so there are no migrations yet. Example for the future:
 *   1: (d) => ({ ...d, schemaVersion: 2, sections: (d.sections as unknown[]).map(...) }),
 */
export const DOCUMENT_MIGRATIONS: Readonly<Record<number, Migration>> = {};

export type ParseFailure = {
  ok: false;
  /** `newer-version`: written by a newer app — must not be overwritten. `invalid`: corrupted/unknown. */
  reason: 'newer-version' | 'invalid';
  issues: string[];
};
export type ParseSuccess<T> = { ok: true; value: T; migrated: boolean };
export type ParseResult<T> = ParseSuccess<T> | ParseFailure;

const isRecord = (v: unknown): v is RawRecord => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Zod issues → "path: message" strings, without any input values. */
export function describeIssues(error: z.ZodError): string[] {
  return error.issues.map((i) => `${i.path.length ? i.path.join('.') : '(root)'}: ${i.message}`);
}

function migrateAndParse<T>(
  raw: unknown,
  schema: z.ZodType<T>,
  migrations: Readonly<Record<number, Migration>>,
): ParseResult<T> {
  if (!isRecord(raw)) return { ok: false, reason: 'invalid', issues: ['(root): not an object'] };
  const version = raw['schemaVersion'];
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return { ok: false, reason: 'invalid', issues: ['schemaVersion: missing or not a positive integer'] };
  }
  if (version > RESUME_SCHEMA_VERSION) {
    return {
      ok: false,
      reason: 'newer-version',
      issues: [`schemaVersion: ${version} is newer than supported ${RESUME_SCHEMA_VERSION}`],
    };
  }

  let doc: RawRecord = raw;
  for (let v = version; v < RESUME_SCHEMA_VERSION; v++) {
    const step = migrations[v];
    if (!step) return { ok: false, reason: 'invalid', issues: [`schemaVersion: no migration from ${v}`] };
    try {
      doc = step(doc);
    } catch {
      return { ok: false, reason: 'invalid', issues: [`schemaVersion: migration from ${v} failed`] };
    }
  }

  const parsed = schema.safeParse(doc);
  if (!parsed.success) return { ok: false, reason: 'invalid', issues: describeIssues(parsed.error) };
  return { ok: true, value: parsed.data, migrated: version !== RESUME_SCHEMA_VERSION };
}

export function parseResumeDocument(raw: unknown): ParseResult<ResumeDocument> {
  return migrateAndParse(raw, ResumeDocumentSchema, DOCUMENT_MIGRATIONS);
}

export function parseProfile(raw: unknown): ParseResult<Profile> {
  return migrateAndParse(raw, ProfileSchema, DOCUMENT_MIGRATIONS);
}

/** Strict validation of an in-memory document before writing. Throws with path-only issues. */
export function assertValidResume(doc: unknown): asserts doc is ResumeDocument {
  const r = ResumeDocumentSchema.safeParse(doc);
  if (!r.success) throw new DocumentValidationError(describeIssues(r.error));
}

export class DocumentValidationError extends Error {
  readonly issues: string[];
  constructor(issues: string[]) {
    super(
      `Invalid document (${issues.length} issue${issues.length === 1 ? '' : 's'}): ${issues.slice(0, 3).join('; ')}`,
    );
    this.name = 'DocumentValidationError';
    this.issues = issues;
  }
}
