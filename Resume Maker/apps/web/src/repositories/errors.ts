/**
 * Typed storage errors (DATABASE_SCHEMA.md §8). Messages are user-safe and never contain
 * resume content. Validation failures use DocumentValidationError from @applymate/resume-schema.
 */
export { DocumentValidationError } from '@applymate/resume-schema';

export class ConflictError extends Error {
  readonly currentRevision: number;
  constructor(currentRevision: number) {
    super('This item was changed in another tab or by an import.');
    this.name = 'ConflictError';
    this.currentRevision = currentRevision;
  }
}

/** Named RecordNotFoundError: "NotFoundError" collides with Dexie's built-in error name, which Dexie re-wraps. */
export class RecordNotFoundError extends Error {
  constructor() {
    super('This item no longer exists. It may have been deleted in another tab.');
    this.name = 'RecordNotFoundError';
  }
}

export class StorageFullError extends Error {
  constructor() {
    super('Storage is full. Download a backup, then delete resumes you no longer need.');
    this.name = 'StorageFullError';
  }
}

export class StorageUnavailableError extends Error {
  constructor() {
    super(`Your browser is not allowing ${APP_NAME} to store data on this device.`);
    this.name = 'StorageUnavailableError';
  }
}

export class NewerDataError extends Error {
  constructor() {
    super(`This data was saved by a newer version of ${APP_NAME}. Reload the page to update.`);
    this.name = 'NewerDataError';
  }
}

export class RecordQuarantinedError extends Error {
  constructor() {
    super('This item could not be opened because its data is damaged. It has been set aside, not deleted.');
    this.name = 'RecordQuarantinedError';
  }
}

export class DocumentTooLargeError extends Error {
  constructor(limitBytes: number) {
    super(`This resume is larger than the ${Math.round(limitBytes / 1_000_000)} MB limit.`);
    this.name = 'DocumentTooLargeError';
  }
}

const OWN_ERRORS = [
  ConflictError,
  RecordNotFoundError,
  StorageFullError,
  StorageUnavailableError,
  NewerDataError,
  RecordQuarantinedError,
  DocumentTooLargeError,
];

/** Maps raw IndexedDB / Dexie failures to typed errors. Unknown errors pass through. */
export function mapStorageError(e: unknown): unknown {
  // Dexie may wrap errors thrown inside a transaction; unwrap our own typed errors.
  const inner: unknown = isObject(e) ? Reflect.get(e, 'inner') : undefined;
  if (OWN_ERRORS.some((C) => inner instanceof C)) return inner;
  if (OWN_ERRORS.some((C) => e instanceof C)) return e;
  const names = [errorName(e), errorName(isObject(e) ? Reflect.get(e, 'inner') : undefined)];
  if (names.some((n) => n === 'QuotaExceededError')) return new StorageFullError();
  if (names.some((n) => n === 'VersionError')) return new NewerDataError();
  if (names.some((n) => n === 'MissingAPIError' || n === 'InvalidStateError' || n === 'OpenFailedError')) {
    return new StorageUnavailableError();
  }
  return e;
}

const isObject = (v: unknown): v is object => typeof v === 'object' && v !== null;
function errorName(e: unknown): string | undefined {
  if (!isObject(e)) return undefined;
  const n = Reflect.get(e, 'name');
  return typeof n === 'string' ? n : undefined;
}
import { APP_NAME } from '@applymate/resume-schema/brand';
