/**
 * Editor state: the working document, undo/redo history and autosave (DATABASE_SCHEMA.md §5).
 *
 * Autosave
 *  - Saves 800 ms after the last change, and immediately when the page is hidden, closed or the editor
 *    is left. A save that starts while another is running is queued, never run in parallel.
 *  - Every save sends the revision it started from. If another tab saved in between, the repository
 *    throws ConflictError and autosave stops until the user chooses which version to keep.
 *  - Changes from another tab are loaded automatically while there are no unsaved local changes.
 */
import type { ResumeDocument } from '@applymate/resume-schema';
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { ConflictError, RecordNotFoundError } from '../../repositories/errors.ts';
import { clearDraft, readDraft, writeDraft } from '../../repositories/local/draftStore.ts';
import type { ResumeRepository } from '../../repositories/types.ts';

/** What the editor needs from storage (a resume repository, or the profile adapter). */
export type EditorRepository = Pick<ResumeRepository, 'get' | 'save' | 'subscribe'>;
import { historyReducer, initHistory, redoLabel, undoLabel, type History, type HistoryAction } from './history.ts';

export const AUTOSAVE_DELAY_MS = 800;

export type SaveStatus =
  | { kind: 'saved'; at: string }
  | { kind: 'unsaved' }
  | { kind: 'saving' }
  | { kind: 'error'; message: string }
  /** Another tab saved a newer revision; autosave is paused until resolved. */
  | { kind: 'conflict' }
  /** Deleted in another tab; autosave is paused. */
  | { kind: 'deleted' };

type Reducer = (s: History<ResumeDocument>, a: HistoryAction<ResumeDocument>) => History<ResumeDocument>;
const reducer: Reducer = historyReducer;

const failureMessage = (e: unknown) =>
  e instanceof Error ? e.message : 'Your changes could not be saved. Please try again.';

export type EditorOptions = {
  /** Keep an emergency copy of unsaved edits when the page is hidden or closed (off in temporary mode). */
  emergencyCopies?: boolean;
};

export function useResumeEditor(repo: EditorRepository, initial: ResumeDocument, options: EditorOptions = {}) {
  const emergencyCopies = options.emergencyCopies ?? false;
  const [history, dispatch] = useReducer(reducer, initial, initHistory);
  const doc = history.present;
  const [status, setStatus] = useState<SaveStatus>({ kind: 'saved', at: initial.updatedAt });
  /** Set when changes from another tab were loaded; the page announces it. */
  const [externalUpdates, setExternalUpdates] = useState(0);

  const docRef = useRef(doc);
  /** The newest document, updated right after each render (`docRef` catches up later, in an effect). */
  const latestDoc = useRef(doc);
  useLayoutEffect(() => {
    latestDoc.current = doc;
  }, [doc]);
  /** Set when unsaved edits from a closed page were restored on load; the page tells the user. */
  const [restoredDraft, setRestoredDraft] = useState(false);
  /** The working-document object last written to storage (identity comparison = "no unsaved changes"). */
  const savedDoc = useRef(initial);
  /** Revision the next save must start from. */
  const baseRevision = useRef(initial.revision);
  /** Highest revision known to this editor, so our own change notifications are ignored. */
  const knownRevision = useRef(initial.revision);
  const inflight = useRef<Promise<void> | null>(null);
  const queued = useRef(false);
  /** Conflict or deletion: no saving until the user decides. */
  const paused = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /**
   * Edits are counted synchronously when they are dispatched; `docRef` only catches up after React renders.
   * Any edit not yet reflected in `docRef` makes the editor dirty, so a change notification from another tab
   * arriving in that gap can never be mistaken for "no local changes" (which would overwrite the edit).
   */
  const edits = useRef(0);
  const editsInDoc = useRef(0);
  /** True when this tab has nothing that is not in storage. */
  const isClean = useCallback(
    () =>
      edits.current === editsInDoc.current &&
      docRef.current === savedDoc.current &&
      !inflight.current &&
      !paused.current,
    [],
  );
  /** Latest `flush`, for the follow-up save it schedules for itself. */
  const flushRef = useRef<() => Promise<void>>(() => Promise.resolve());
  const clearTimer = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
  }, []);

  const flush = useCallback((): Promise<void> => {
    clearTimer();
    if (paused.current) return Promise.resolve();
    if (inflight.current) {
      queued.current = true;
      return inflight.current;
    }
    const target = docRef.current;
    if (target === savedDoc.current) return Promise.resolve();

    const expected = baseRevision.current;
    knownRevision.current = Math.max(knownRevision.current, expected + 1);
    setStatus({ kind: 'saving' });
    let failed = false;
    const run = repo.save(target, expected).then(
      (record) => {
        baseRevision.current = record.revision;
        knownRevision.current = Math.max(knownRevision.current, record.revision);
        savedDoc.current = target;
        if (docRef.current === target) setStatus({ kind: 'saved', at: record.updatedAt });
        // Everything is stored: the emergency copy is no longer needed.
        if (latestDoc.current === target) clearDraft(initial.id);
      },
      (e: unknown) => {
        failed = true;
        if (e instanceof ConflictError) {
          paused.current = true;
          knownRevision.current = Math.max(knownRevision.current, e.currentRevision);
          setStatus({ kind: 'conflict' });
        } else if (e instanceof RecordNotFoundError) {
          paused.current = true;
          setStatus({ kind: 'deleted' });
        } else {
          setStatus({ kind: 'error', message: failureMessage(e) });
        }
      },
    );
    const done = run.then(() => {
      inflight.current = null;
      const again = queued.current;
      queued.current = false;
      if (paused.current || docRef.current === savedDoc.current) return;
      if (!failed) setStatus({ kind: 'unsaved' });
      // Changes made during the save: save them now if a flush was requested, else on the normal delay.
      if (again) return flushRef.current();
      if (!failed) timer.current = setTimeout(() => void flushRef.current(), AUTOSAVE_DELAY_MS);
      return undefined;
    });
    inflight.current = done;
    return done;
  }, [repo, clearTimer, initial.id]);
  useLayoutEffect(() => {
    flushRef.current = flush;
  }, [flush]);

  // Update the dirty flag before paint so an edited field cannot still display Saved.
  useLayoutEffect(() => {
    docRef.current = doc;
    editsInDoc.current = edits.current;
    if (paused.current) return;
    if (doc === savedDoc.current) {
      if (!inflight.current) {
        clearTimer();
        setStatus((s) => (s.kind === 'unsaved' ? { kind: 'saved', at: new Date().toISOString() } : s));
      }
      return;
    }
    setStatus((s) => (s.kind === 'saving' || s.kind === 'error' || s.kind === 'unsaved' ? s : { kind: 'unsaved' }));
    clearTimer();
    timer.current = setTimeout(() => void flush(), AUTOSAVE_DELAY_MS);
  }, [doc, flush, clearTimer]);

  // Save immediately when the page is hidden, closed or the editor is left. The save is asynchronous and a closing
  // page may end before it finishes (seen in mobile Safari), so an emergency copy is written synchronously first.
  useEffect(() => {
    const emergencyCopy = () => {
      if (!emergencyCopies || paused.current || latestDoc.current === savedDoc.current) return;
      writeDraft(initial.id, baseRevision.current, latestDoc.current);
    };
    const onVisibility = () => {
      if (document.visibilityState !== 'hidden') return;
      emergencyCopy();
      void flush();
    };
    const onPageHide = () => {
      emergencyCopy();
      void flush();
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (edits.current === editsInDoc.current && docRef.current === savedDoc.current && !inflight.current) return;
      emergencyCopy();
      void flush(); // no-op while paused (conflict / deleted): those changes are not saved yet
      // Ask the browser to confirm leaving: the save may not finish before the page unloads.
      e.preventDefault();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', onBeforeUnload);
      void flush();
    };
  }, [flush, emergencyCopies, initial.id]);

  /**
   * Loads the stored version. `onlyIfClean`: for changes from other tabs. If the user edits while the stored
   * version is being read, nothing is overwritten: autosave pauses and the conflict choice is shown instead.
   */
  const reloadFromStorage = useCallback(
    async (opts: { onlyIfClean?: boolean } = {}) => {
      const fresh = await repo.get(initial.id);
      if (!fresh) {
        paused.current = true;
        setStatus({ kind: 'deleted' });
        return false;
      }
      if (opts.onlyIfClean && !isClean()) {
        paused.current = true;
        clearTimer();
        setStatus({ kind: 'conflict' });
        return false;
      }
      clearTimer();
      edits.current = 0;
      editsInDoc.current = 0;
      savedDoc.current = fresh;
      docRef.current = fresh;
      baseRevision.current = fresh.revision;
      knownRevision.current = Math.max(knownRevision.current, fresh.revision);
      paused.current = false;
      dispatch({ type: 'reset', value: fresh });
      setStatus({ kind: 'saved', at: fresh.updatedAt });
      return true;
    },
    [repo, initial.id, clearTimer, isClean],
  );

  // Changes from other tabs.
  useEffect(
    () =>
      repo.subscribe((e) => {
        if (e.type === 'erased') {
          paused.current = true;
          clearTimer();
          setStatus({ kind: 'deleted' });
          return;
        }
        if (e.type === 'cleared') {
          // Many records changed (e.g. restore from a backup); revisions are not comparable across a restore.
          if (isClean()) {
            void reloadFromStorage({ onlyIfClean: true }).then((ok) => {
              if (ok) setExternalUpdates((n) => n + 1);
            });
          } else {
            paused.current = true;
            clearTimer();
            setStatus({ kind: 'conflict' });
          }
          return;
        }
        if (e.table !== 'resumes' || e.id !== initial.id) return;
        if (e.type === 'deleted') {
          paused.current = true;
          clearTimer();
          setStatus({ kind: 'deleted' });
          return;
        }
        if (e.revision <= knownRevision.current) return; // our own save, or already known
        knownRevision.current = e.revision;
        if (isClean()) {
          void reloadFromStorage({ onlyIfClean: true }).then((ok) => {
            if (ok) setExternalUpdates((n) => n + 1);
          });
        } else {
          paused.current = true;
          clearTimer();
          setStatus({ kind: 'conflict' });
        }
      }),
    [repo, initial.id, reloadFromStorage, clearTimer, isClean],
  );

  /** Conflict: overwrite the other tab's version with this one. */
  const keepMine = useCallback(async () => {
    const latest = await repo.get(initial.id);
    if (!latest) {
      setStatus({ kind: 'deleted' });
      return;
    }
    baseRevision.current = latest.revision;
    knownRevision.current = Math.max(knownRevision.current, latest.revision);
    savedDoc.current = latest; // anything different from the working copy counts as unsaved
    paused.current = false;
    await flush();
  }, [repo, initial.id, flush]);

  const change = useCallback((label: string, recipe: (d: ResumeDocument) => ResumeDocument, key?: string) => {
    edits.current++;
    dispatch({ type: 'change', recipe, label, key, at: Date.now() });
  }, []);
  const undo = useCallback(() => {
    edits.current++;
    dispatch({ type: 'undo' });
  }, []);
  const redo = useCallback(() => {
    edits.current++;
    dispatch({ type: 'redo' });
  }, []);
  const loadTheirs = useCallback(() => reloadFromStorage(), [reloadFromStorage]);

  // On open: restore edits from a page that closed before saving them, if nothing newer was saved since.
  // As a normal (undoable) change, so autosave stores it and Undo takes it back.
  useEffect(() => {
    if (!emergencyCopies) return;
    const draft = readDraft(initial.id);
    if (!draft) return;
    clearDraft(initial.id);
    if (draft.base !== initial.revision || JSON.stringify(draft.doc) === JSON.stringify(initial)) return;
    change('Restore unsaved changes', () => draft.doc);
    setRestoredDraft(true);
    // Runs once, for the document this editor opened with.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    doc,
    status,
    change,
    undo,
    redo,
    undoLabel: undoLabel(history),
    redoLabel: redoLabel(history),
    /** Save now (Retry button). */
    flush,
    keepMine,
    /** Conflict: discard local changes and load the stored version. */
    loadTheirs,
    externalUpdates,
    /** Unsaved edits from a page that closed early were restored on open. */
    restoredDraft,
  };
}
