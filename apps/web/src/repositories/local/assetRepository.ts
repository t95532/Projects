import { newId, type UUID } from '@applymate/resume-schema';
import { mapStorageError } from '../errors.ts';
import type { AssetInput, AssetRecord, AssetRepository } from '../types.ts';
import type { ApplyMateDB } from './db.ts';

/** DATABASE_SCHEMA.md §6: photo limit after re-encoding. */
export const MAX_ASSET_BYTES = 2_000_000;

async function sha256Hex(blob: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Reads basics.photoAssetId from an untrusted stored document. */
function photoIdOf(raw: unknown): string | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const basics: unknown = Reflect.get(raw, 'basics');
  if (typeof basics !== 'object' || basics === null) return undefined;
  const id: unknown = Reflect.get(basics, 'photoAssetId');
  return typeof id === 'string' ? id : undefined;
}

/**
 * Deletes assets referenced by no resume and no profile. Must run inside a transaction that
 * includes resumes, profiles and assets (callers pass their own transaction).
 */
export async function collectAssetGarbage(db: ApplyMateDB): Promise<number> {
  const referenced = new Set<string>();
  await db.resumes.each((r) => {
    const id = photoIdOf(r);
    if (id) referenced.add(id);
  });
  await db.profiles.each((p) => {
    const id = photoIdOf(p);
    if (id) referenced.add(id);
  });
  const orphaned = (await db.assets.toCollection().primaryKeys()).filter((id) => !referenced.has(id));
  await db.assets.bulkDelete(orphaned);
  return orphaned.length;
}

export class LocalAssetRepository implements AssetRepository {
  constructor(
    private readonly db: ApplyMateDB,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async put(input: AssetInput): Promise<UUID> {
    if (input.bytes.size > MAX_ASSET_BYTES) throw new RangeError('Photo is larger than 2 MB after processing.');
    // Hash before opening the transaction: awaiting non-IndexedDB work inside it would auto-commit it.
    const sha256 = await sha256Hex(input.bytes);
    try {
      return await this.db.transaction('rw', this.db.assets, async () => {
        const existing = await this.db.assets.where('sha256').equals(sha256).first();
        if (existing) return existing.id;
        const record: AssetRecord = { ...input, id: newId(), createdAt: this.now().toISOString(), sha256 };
        await this.db.assets.add(record);
        return record.id;
      });
    } catch (e) {
      throw mapStorageError(e);
    }
  }

  get(id: UUID): Promise<AssetRecord | undefined> {
    return this.db.assets.get(id);
  }

  async collectGarbage(): Promise<number> {
    try {
      return await this.db.transaction('rw', [this.db.resumes, this.db.profiles, this.db.assets], () =>
        collectAssetGarbage(this.db),
      );
    } catch (e) {
      throw mapStorageError(e);
    }
  }
}
