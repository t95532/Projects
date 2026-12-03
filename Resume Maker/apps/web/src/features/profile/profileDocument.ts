/**
 * The master profile (DATABASE_SCHEMA.md §3.2, TD-014) is edited with the resume editor. A profile has
 * the same `basics` and `sections` as a resume, so it is shown to the editor as a document and saved
 * back through the profile repository. Only basics and sections are ever written to the profile.
 */
import {
  createSection,
  DEFAULT_NEW_RESUME_SECTIONS,
  DEFAULT_SETTINGS,
  newId,
  RESUME_SCHEMA_VERSION,
  type Profile,
  type ResumeDocument,
} from '@applymate/resume-schema';
import type { LocalStore } from '../../repositories/local/store.ts';
import type { ChangeEvent } from '../../repositories/types.ts';
import type { EditorRepository } from '../editor/useResumeEditor.ts';

export const PROFILE_TITLE = 'My profile';

export function profileToDoc(p: Profile): ResumeDocument {
  return {
    schemaVersion: RESUME_SCHEMA_VERSION,
    id: p.id,
    title: PROFILE_TITLE,
    basics: p.basics,
    sections: p.sections,
    templateId: 'ats-standard',
    settings: { ...DEFAULT_SETTINGS },
    revision: p.revision,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

export function docToProfile(d: ResumeDocument): Profile {
  return {
    schemaVersion: RESUME_SCHEMA_VERSION,
    id: d.id,
    basics: d.basics,
    sections: d.sections,
    revision: d.revision,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
  };
}

/** A profile that does not exist yet: revision 0, so its first save creates it. */
export function newProfileDoc(now = new Date()): ResumeDocument {
  const ts = now.toISOString();
  return profileToDoc({
    schemaVersion: RESUME_SCHEMA_VERSION,
    id: newId(),
    basics: { fullName: '', links: [] },
    sections: DEFAULT_NEW_RESUME_SECTIONS.map((k) => createSection(k)),
    revision: 0,
    createdAt: ts,
    updatedAt: ts,
  });
}

/** The profile repository, as the editor sees it. Change messages about the profile are passed through. */
export function profileEditorRepository(store: LocalStore): EditorRepository {
  return {
    get: async () => {
      const p = await store.profiles.get();
      return p ? profileToDoc(p) : undefined;
    },
    save: async (doc, expectedRevision) => profileToDoc(await store.profiles.save(docToProfile(doc), expectedRevision)),
    subscribe: (listener) =>
      store.bus.subscribe((e: ChangeEvent) => {
        if (e.type === 'cleared' || e.type === 'erased') listener(e);
        else if (e.table === 'profiles') listener({ ...e, table: 'resumes' });
      }),
  };
}
