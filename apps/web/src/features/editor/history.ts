/**
 * In-memory undo/redo history (not persisted). Pure reducer so it can be unit-tested and is safe under
 * React StrictMode's double invocation.
 *
 * Typing is coalesced: consecutive changes with the same `key` (one field) less than COALESCE_MS apart
 * form one undo step, so Undo removes a burst of typing rather than a single character.
 */
export const HISTORY_LIMIT = 100;
export const COALESCE_MS = 500; // TD-015

type Entry<T> = { value: T; label: string };

export type History<T> = {
  past: Entry<T>[];
  present: T;
  future: Entry<T>[];
  /** Coalescing state for the most recent change. */
  lastKey: string | null;
  lastAt: number;
};

export type HistoryAction<T> =
  | { type: 'change'; recipe: (v: T) => T; label: string; key?: string | undefined; at: number }
  | { type: 'undo' }
  | { type: 'redo' }
  /** Replace everything (e.g. reloaded from storage); history is cleared. */
  | { type: 'reset'; value: T };

export const initHistory = <T>(value: T): History<T> => ({
  past: [],
  present: value,
  future: [],
  lastKey: null,
  lastAt: 0,
});

export function historyReducer<T>(state: History<T>, action: HistoryAction<T>): History<T> {
  switch (action.type) {
    case 'change': {
      const next = action.recipe(state.present);
      if (Object.is(next, state.present)) return state;
      const coalesce =
        action.key !== undefined &&
        action.key === state.lastKey &&
        action.at - state.lastAt < COALESCE_MS &&
        state.future.length === 0 &&
        state.past.length > 0;
      if (coalesce) return { ...state, present: next, lastAt: action.at };
      return {
        past: [...state.past, { value: state.present, label: action.label }].slice(-HISTORY_LIMIT),
        present: next,
        future: [],
        lastKey: action.key ?? null,
        lastAt: action.at,
      };
    }
    case 'undo': {
      const prev = state.past.at(-1);
      if (!prev) return state;
      return {
        past: state.past.slice(0, -1),
        present: prev.value,
        future: [...state.future, { value: state.present, label: prev.label }],
        lastKey: null,
        lastAt: 0,
      };
    }
    case 'redo': {
      const next = state.future.at(-1);
      if (!next) return state;
      return {
        past: [...state.past, { value: state.present, label: next.label }],
        present: next.value,
        future: state.future.slice(0, -1),
        lastKey: null,
        lastAt: 0,
      };
    }
    case 'reset':
      return initHistory(action.value);
  }
}

/** Label of the change that Undo / Redo would revert or re-apply. */
export const undoLabel = <T>(h: History<T>) => h.past.at(-1)?.label;
export const redoLabel = <T>(h: History<T>) => h.future.at(-1)?.label;
