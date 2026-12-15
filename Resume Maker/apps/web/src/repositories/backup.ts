/**
 * Backup file format and validation (RESUME_DATA_MODEL.md §7, DATABASE_SCHEMA.md §9).
 *
 * `parseBackupText` is pure: it validates and migrates every record and returns a preview. Nothing is
 * written. Records that cannot be used (damaged, or saved by a newer version) are kept as "set aside"
 * entries so an import never drops data silently; they go to the quarantine table.
 */
import { APP_NAME } from '@applymate/resume-schema/brand';
import {
  describeIssues,
  IdSchema,
  parseProfile,
  parseResumeDocument,
  type Profile,
  type ResumeDocument,
} from '@applymate/resume-schema';
import { z } from 'zod';
// Neither module imports Dexie at runtime, so this file stays small enough for the import worker.
import { MAX_RESUME_BYTES } from './local/resumeRepository.ts';
import { SETTINGS } from './local/settingsRepository.ts';

export const BACKUP_FORMAT = 'applymate-backup';
export const BACKUP_FORMAT_VERSION = 1;
/** DATABASE_SCHEMA.md §6. */
export const MAX_BACKUP_BYTES = 50_000_000;
export const MAX_ASSET_BYTES = 2_000_000;
/** Settings that describe the user's preferences (not this device's state) travel with a backup. */
export const PORTABLE_SETTINGS = ['library.sort'] as const;
type PortableKey = (typeof PORTABLE_SETTINGS)[number];

export type BackupAsset = {
  id: string;
  mimeType: 'image/jpeg' | 'image/png';
  width: number;
  height: number;
  sha256: string;
  dataBase64: string;
};

export type SetAsideRecord = {
  table: 'resumes' | 'profiles';
  /** Field paths and messages only; never values. */
  reason: string;
  record: unknown;
};

export type BackupFile = {
  format: typeof BACKUP_FORMAT;
  formatVersion: typeof BACKUP_FORMAT_VERSION;
  exportedAt: string;
  appVersion: string;
  profile?: Profile;
  resumes: ResumeDocument[];
  assets: BackupAsset[];
  settings: Partial<Record<PortableKey, unknown>>;
  /** Records this browser could not open, exported unchanged so a newer version may recover them. */
  setAside: SetAsideRecord[];
};

export type ImportPreview = {
  exportedAt: string;
  appVersion: string;
  resumes: ResumeDocument[];
  profile: Profile | undefined;
  assets: BackupAsset[];
  settings: Partial<Record<PortableKey, unknown>>;
  /** Unusable records from the file; kept in quarantine on import. */
  setAside: SetAsideRecord[];
  /** Human-readable list of what could not be used, for the preview dialog. */
  problems: string[];
};

export type ParseResult = { ok: true; preview: ImportPreview } | { ok: false; message: string };

const byteSize = (v: unknown) => new TextEncoder().encode(JSON.stringify(v)).length;

/** File signatures: a photo must really be the image type it claims (Phase 8 security review). */
const SIGNATURES: Record<'image/jpeg' | 'image/png', number[]> = {
  'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  'image/jpeg': [0xff, 0xd8, 0xff],
};

/** True when the base64 data starts with the signature of `mimeType` (only the first 12 characters are decoded). */
export function hasImageSignature(dataBase64: string, mimeType: 'image/jpeg' | 'image/png'): boolean {
  let head: Uint8Array;
  try {
    head = base64ToBytes(dataBase64.slice(0, 12));
  } catch {
    return false;
  }
  return SIGNATURES[mimeType].every((b, i) => head[i] === b);
}

const AssetSchema = z
  .strictObject({
    id: IdSchema,
    mimeType: z.enum(['image/jpeg', 'image/png']),
    width: z.int().min(1).max(1200),
    height: z.int().min(1).max(1200),
    sha256: z.string().regex(/^[0-9a-f]{64}$/),
    // base64 of at most MAX_ASSET_BYTES bytes
    dataBase64: z
      .string()
      .max(Math.ceil(MAX_ASSET_BYTES / 3) * 4)
      .regex(/^[A-Za-z0-9+/]*={0,2}$/),
  })
  .refine((a) => hasImageSignature(a.dataBase64, a.mimeType), {
    message: 'The data is not the image type it claims to be',
    path: ['dataBase64'],
  });

const SetAsideSchema = z.strictObject({
  table: z.enum(['resumes', 'profiles']),
  reason: z.string().max(10_000),
  record: z.unknown(),
});

/** The envelope only; records are validated one by one so one bad record does not reject the file. */
const EnvelopeSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  formatVersion: z.literal(BACKUP_FORMAT_VERSION),
  exportedAt: z.iso.datetime(),
  appVersion: z.string().max(50),
  profile: z.unknown().optional(),
  resumes: z.array(z.unknown()).max(1000),
  assets: z.array(z.unknown()).max(1000),
  settings: z.record(z.string(), z.unknown()).optional(),
  setAside: z.array(z.unknown()).max(1000).optional(),
});

/** A short, user-facing label for a record that may be damaged (its title, if it has a usable one). */
function labelOf(raw: unknown, fallback: string): string {
  const title: unknown = typeof raw === 'object' && raw !== null ? Reflect.get(raw, 'title') : undefined;
  return typeof title === 'string' && title.trim() !== '' && title.length <= 120 ? `“${title}”` : fallback;
}

export function parseBackupText(text: string): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, message: `This file is not a ${APP_NAME} backup (it is not valid JSON).` };
  }
  if (typeof data !== 'object' || data === null || Reflect.get(data, 'format') !== BACKUP_FORMAT) {
    return { ok: false, message: `This file is not a ${APP_NAME} backup.` };
  }
  const version: unknown = Reflect.get(data, 'formatVersion');
  if (typeof version === 'number' && version > BACKUP_FORMAT_VERSION) {
    return {
      ok: false,
      message: `This backup was made by a newer version of ${APP_NAME}. Reload the page to update, then try again.`,
    };
  }
  const env = EnvelopeSchema.safeParse(data);
  if (!env.success) {
    return { ok: false, message: `This backup file is damaged (${describeIssues(env.error).slice(0, 3).join('; ')}).` };
  }
  const e = env.data;

  const resumes: ResumeDocument[] = [];
  const setAside: SetAsideRecord[] = [];
  const problems: string[] = [];

  e.resumes.forEach((raw, i) => {
    const label = labelOf(raw, `Resume ${i + 1}`);
    const r = parseResumeDocument(raw);
    if (r.ok && byteSize(r.value) <= MAX_RESUME_BYTES) {
      resumes.push(r.value);
    } else {
      const reason = r.ok
        ? 'Larger than the 1 MB limit for one resume.'
        : r.reason === 'newer-version'
          ? `Saved by a newer version of ${APP_NAME}.`
          : `Damaged: ${r.issues.slice(0, 5).join('; ')}`;
      setAside.push({ table: 'resumes', reason, record: raw });
      problems.push(`${label}: ${reason}`);
    }
  });

  let profile: Profile | undefined;
  if (e.profile !== undefined) {
    const p = parseProfile(e.profile);
    if (p.ok) profile = p.value;
    else {
      const reason =
        p.reason === 'newer-version'
          ? `Saved by a newer version of ${APP_NAME}.`
          : `Damaged: ${p.issues.slice(0, 5).join('; ')}`;
      setAside.push({ table: 'profiles', reason, record: e.profile });
      problems.push(`Profile: ${reason}`);
    }
  }

  const assets: BackupAsset[] = [];
  let badAssets = 0;
  for (const raw of e.assets) {
    const a = AssetSchema.safeParse(raw);
    if (a.success) assets.push(a.data);
    else badAssets++;
  }
  if (badAssets > 0)
    problems.push(`${badAssets} photo${badAssets === 1 ? '' : 's'} could not be read and will be skipped.`);

  for (const raw of e.setAside ?? []) {
    const s = SetAsideSchema.safeParse(raw);
    if (s.success) setAside.push(s.data);
  }
  const carried = (e.setAside ?? []).length;
  if (carried > 0)
    problems.push(`${carried} record${carried === 1 ? '' : 's'} that could not be opened when the backup was made.`);

  const settings: Partial<Record<PortableKey, unknown>> = {};
  for (const key of PORTABLE_SETTINGS) {
    const v = SETTINGS[key].schema.safeParse(e.settings?.[key]);
    if (v.success) settings[key] = v.data;
  }

  return {
    ok: true,
    preview: {
      exportedAt: e.exportedAt,
      appVersion: e.appVersion,
      resumes,
      profile,
      assets,
      settings,
      setAside,
      problems,
    },
  };
}

// ── base64 (browser and Node 24 both provide atob/btoa) ─────────────
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

export const backupFileName = (now: Date) => `${APP_NAME}-backup-${now.toISOString().slice(0, 10)}.json`;
