import {
  sectionHasContent,
  sectionTitle,
  assertValidResume,
  cloneWithNewIds,
  parseResumeDocument,
  type ResumeDocument,
  type UUID,
} from '@applymate/resume-schema';
import {
  ConflictError,
  DocumentTooLargeError,
  mapStorageError,
  NewerDataError,
  RecordNotFoundError,
  RecordQuarantinedError,
} from '../errors.ts';
import type { ChangeEvent, ResumeList, ResumeRepository, ResumeSummary, Unsubscribe } from '../types.ts';
import { collectAssetGarbage } from './assetRepository.ts';
import type { ChangeBus } from './changeBus.ts';
import type { ApplyMateDB } from './db.ts';

/** DATABASE_SCHEMA.md §6: single resume JSON limit. */
export const MAX_RESUME_BYTES = 1_000_000;

const byteSize = (v: unknown) => new TextEncoder().encode(JSON.stringify(v)).length;

function outline(d: ResumeDocument) {
  const visible = d.sections.filter((s) => s.visible && sectionHasContent(s));
  const missing: string[] = [];
  if (!d.basics.fullName.trim()) missing.push('name');
  if (!d.basics.email?.trim() && !d.basics.phone?.trim()) missing.push('email or phone');
  if (!visible.length) missing.push('a section with content');
  return { labels: visible.slice(0, 4).map(sectionTitle), missing };
}
const summarize = (d: ResumeDocument): ResumeSummary => ({
  id: d.id,
  title: d.title,
  targetRole: d.targetRole,
  fullName: d.basics.fullName,
  outline: outline(d),
  templateId: d.templateId,
  createdAt: d.createdAt,
  updatedAt: d.updatedAt,
  revision: d.revision,
});

/** Reads `revision` from an untrusted stored record without parsing the whole document. */
function storedRevision(raw: unknown): number {
  const r = typeof raw === 'object' && raw !== null ? Reflect.get(raw, 'revision') : undefined;
  return typeof r === 'number' && Number.isInteger(r) ? r : 0;
}

export class LocalResumeRepository implements ResumeRepository {
  constructor(
    private readonly db: ApplyMateDB,
    private readonly bus: ChangeBus,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async list(): Promise<ResumeList> {
    return this.guard(async () => {
      const rows = await this.db.resumes.toArray();
      const items: ResumeSummary[] = [];
      const invalid: { id: unknown; raw: unknown; reason: string }[] = [];
      let newerVersion = 0;
      for (const raw of rows) {
        const r = parseResumeDocument(raw);
        if (r.ok) items.push(summarize(r.value));
        else if (r.reason === 'newer-version') newerVersion++;
        else invalid.push({ id: idOf(raw), raw, reason: r.issues.join('; ') });
      }
      for (const bad of invalid) await this.quarantine(bad.id, bad.raw, bad.reason);
      const quarantined = await this.db.quarantine.where('table').equals('resumes').count();
      items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      return { items, quarantined, newerVersion };
    });
  }

  async get(id: UUID): Promise<ResumeDocument | undefined> {
    return this.guard(async () => {
      const raw = await this.db.resumes.get(id);
      if (raw === undefined) return undefined;
      const r = parseResumeDocument(raw);
      if (r.ok) return r.value;
      if (r.reason === 'newer-version') throw new NewerDataError();
      await this.quarantine(id, raw, r.issues.join('; '));
      throw new RecordQuarantinedError();
    });
  }

  async create(doc: ResumeDocument): Promise<ResumeDocument> {
    const stamp = this.now().toISOString();
    const record: ResumeDocument = { ...doc, revision: 1, createdAt: stamp, updatedAt: stamp };
    this.validate(record);
    await this.guard(() => this.db.resumes.add(record));
    this.bus.publish({ type: 'saved', table: 'resumes', id: record.id, revision: 1 });
    return record;
  }

  async save(doc: ResumeDocument, expectedRevision: number): Promise<ResumeDocument> {
    const record: ResumeDocument = { ...doc, revision: expectedRevision + 1, updatedAt: this.now().toISOString() };
    this.validate(record);
    await this.guard(() =>
      this.db.transaction('rw', this.db.resumes, async () => {
        const current = await this.db.resumes.get(doc.id);
        if (current === undefined) throw new RecordNotFoundError();
        const rev = storedRevision(current);
        if (rev !== expectedRevision) throw new ConflictError(rev);
        await this.db.resumes.put(record);
      }),
    );
    this.bus.publish({ type: 'saved', table: 'resumes', id: record.id, revision: record.revision });
    return record;
  }

  async duplicate(id: UUID, title: string): Promise<ResumeDocument> {
    const source = await this.get(id);
    if (!source) throw new RecordNotFoundError();
    return this.create(cloneWithNewIds(source, title, this.now()));
  }

  async rename(id: UUID, title: string, expectedRevision: number): Promise<ResumeDocument> {
    const doc = await this.get(id);
    if (!doc) throw new RecordNotFoundError();
    return this.save({ ...doc, title }, expectedRevision);
  }

  async delete(id: UUID): Promise<void> {
    await this.guard(() =>
      this.db.transaction('rw', [this.db.resumes, this.db.profiles, this.db.assets], async () => {
        await this.db.resumes.delete(id);
        await collectAssetGarbage(this.db);
      }),
    );
    this.bus.publish({ type: 'deleted', table: 'resumes', id });
  }

  subscribe(listener: (e: ChangeEvent) => void): Unsubscribe {
    return this.bus.subscribe(listener);
  }

  private validate(doc: ResumeDocument) {
    assertValidResume(doc);
    if (byteSize(doc) > MAX_RESUME_BYTES) throw new DocumentTooLargeError(MAX_RESUME_BYTES);
  }

  /** Moves an invalid record to quarantine atomically (DATABASE_SCHEMA.md §3.6). Never deletes data. */
  private async quarantine(id: unknown, raw: unknown, reason: string) {
    await this.db.transaction('rw', this.db.resumes, this.db.quarantine, async () => {
      await this.db.quarantine.add({ table: 'resumes', quarantinedAt: this.now().toISOString(), reason, record: raw });
      if (typeof id === 'string') await this.db.resumes.delete(id);
    });
  }

  private async guard<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (e) {
      throw mapStorageError(e);
    }
  }
}

function idOf(raw: unknown): unknown {
  return typeof raw === 'object' && raw !== null ? Reflect.get(raw, 'id') : undefined;
}
