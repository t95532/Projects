/** Constructors for new records. IDs are UUID v4 from the platform CSPRNG. */
import { RESUME_SCHEMA_VERSION } from './schema.ts';
import type { ResumeDocument, Section, SectionKind } from './types.ts';
import { DEFAULT_SETTINGS } from './types.ts';

export const newId = (): string => crypto.randomUUID();

/** An empty, visible section of the given kind. */
export function createSection(kind: SectionKind, customTitle = 'Additional Information'): Section {
  const base = { id: newId(), visible: true };
  switch (kind) {
    case 'summary':
      return { ...base, kind, content: [], origin: 'user' };
    case 'technicalSkills':
    case 'softSkills':
      return { ...base, kind, groups: [] };
    case 'custom':
      return { ...base, kind, title: customTitle, items: [] };
    case 'experience':
    case 'education':
    case 'projects':
    case 'certifications':
    case 'achievements':
    case 'languages':
    case 'publications':
    case 'volunteer':
      return { ...base, kind, items: [] };
  }
}

/** Sections a new resume starts with; the rest can be added in the editor. */
export const DEFAULT_NEW_RESUME_SECTIONS: readonly SectionKind[] = [
  'summary',
  'experience',
  'education',
  'technicalSkills',
  'projects',
  'certifications',
];

export function createResume(opts: { title: string; templateId?: string; now?: Date }): ResumeDocument {
  const now = (opts.now ?? new Date()).toISOString();
  return {
    schemaVersion: RESUME_SCHEMA_VERSION,
    id: newId(),
    title: opts.title,
    basics: { fullName: '', links: [] },
    sections: DEFAULT_NEW_RESUME_SECTIONS.map((k) => createSection(k)),
    templateId: opts.templateId ?? 'ats-standard',
    settings: { ...DEFAULT_SETTINGS },
    revision: 1,
    createdAt: now,
    updatedAt: now,
  };
}

/** Deep copy with fresh IDs for the document and every nested record (used by duplicate / import-as-copy). */
export function cloneWithNewIds(doc: ResumeDocument, title: string, now = new Date()): ResumeDocument {
  const copy = structuredClone(doc);
  const reId = (o: unknown): void => {
    if (Array.isArray(o)) {
      for (const x of o) reId(x);
    } else if (typeof o === 'object' && o !== null) {
      for (const [k, v] of Object.entries(o)) {
        if (k === 'id' && typeof v === 'string') Reflect.set(o, k, newId());
        else reId(v);
      }
    }
  };
  reId(copy.sections);
  reId(copy.basics.links);
  const ts = now.toISOString();
  return { ...copy, id: newId(), title, revision: 1, createdAt: ts, updatedAt: ts };
}
