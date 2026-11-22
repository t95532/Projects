import { createContext, useContext } from 'react';
import { fieldDomId, pathKey, type IssueIndex } from './issues.ts';

/** Describes one undoable change: its Undo/Redo label and, for typing, the field key used to coalesce. */
export type ChangeMeta = { label: string; key?: string };
/** Applies an immutable update to a value (section, entry, list...) and records it in the history. */
export type Edit<T> = (meta: ChangeMeta, fn: (value: T) => T) => void;

export type EditorServices = {
  issues: IssueIndex;
  /** Fields whose checks are shown inline: blurred at least once, jumped to, or already saved with issues. */
  touched: ReadonlySet<string>;
  touch: (key: string) => void;
  /** Focuses the first of these elements that exists and is enabled, after React has updated the page. */
  focusLater: (domIds: readonly string[]) => void;
  /** Polite screen-reader announcement. */
  announce: (message: string) => void;
};

export const EditorContext = createContext<EditorServices | null>(null);

export function useEditor(): EditorServices {
  const ctx = useContext(EditorContext);
  if (!ctx) throw new Error('useEditor must be used inside the resume editor');
  return ctx;
}

/** Inline check results for the field at `path`, shown once the field has been touched. */
export function useFieldIssue(path: readonly string[]) {
  const { issues, touched, touch } = useEditor();
  const key = pathKey(path);
  const list = touched.has(key) ? (issues.get(key) ?? []) : [];
  return {
    key,
    id: fieldDomId(path),
    error: list.find((i) => i.severity === 'error')?.message,
    warning: list.find((i) => i.severity === 'warning')?.message,
    onBlur: () => touch(key),
  };
}
