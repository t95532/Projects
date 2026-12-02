/**
 * Emergency copies of unsaved edits (Phase 8 M4, N6). When a page is hidden or closed, the normal save to IndexedDB
 * is asynchronous and mobile Safari can end the page before it finishes: the last second of typing was lost. At that
 * moment the editor also writes the unsaved document here, synchronously (localStorage), and restores it the next time
 * the same resume is opened if nothing newer was saved in between.
 *
 * Rules: written only on hide/close and only with unsaved changes; removed after the next successful save; never in
 * temporary mode; removed by "Delete everything"; anything read back is validated like stored data.
 */
import { parseResumeDocument, type ResumeDocument } from '@applymate/resume-schema';

const PREFIX = 'applymate.draft:';

function storage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined; // storage blocked: emergency copies are simply unavailable
  }
}

/** Saves an emergency copy. `base` is the stored revision the edits started from. Never throws. */
export function writeDraft(id: string, base: number, doc: ResumeDocument): void {
  try {
    storage()?.setItem(PREFIX + id, JSON.stringify({ v: 1, base, doc }));
  } catch {
    // Quota exceeded or storage blocked: the normal save is still running; nothing more can be done here.
  }
}

/** The emergency copy for `id`, if one exists and is a valid resume document. */
export function readDraft(id: string): { base: number; doc: ResumeDocument } | undefined {
  const raw = storage()?.getItem(PREFIX + id);
  if (!raw) return undefined;
  try {
    const data: unknown = JSON.parse(raw);
    const base: unknown = typeof data === 'object' && data !== null ? Reflect.get(data, 'base') : undefined;
    const doc: unknown = typeof data === 'object' && data !== null ? Reflect.get(data, 'doc') : undefined;
    const parsed = parseResumeDocument(doc);
    if (typeof base !== 'number' || !parsed.ok || parsed.value.id !== id) return undefined;
    return { base, doc: parsed.value };
  } catch {
    return undefined;
  }
}

export function clearDraft(id: string): void {
  try {
    storage()?.removeItem(PREFIX + id);
  } catch {
    // storage blocked
  }
}

/** Removes every emergency copy ("Delete everything"). */
export function clearAllDrafts(): void {
  const s = storage();
  if (!s) return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < s.length; i++) {
      const k = s.key(i);
      if (k?.startsWith(PREFIX)) keys.push(k);
    }
    for (const k of keys) s.removeItem(k);
  } catch {
    // storage blocked
  }
}
