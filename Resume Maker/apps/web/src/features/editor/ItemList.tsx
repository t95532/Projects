import type { ReactNode } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { IconButton, icons } from '../../components/ui/IconButton.tsx';
import { notify } from '../../components/ui/Toast.tsx';
import { useEditor, type Edit } from './context.ts';
import { moveById, removeById, replaceById } from './docOps.ts';
import { fieldDomId } from './issues.ts';

export const ITEMS_MAX = 50;

type ItemListProps<T extends { id: string }> = {
  /** Path of the owner, e.g. ['sections', sectionId]. Entry paths are [...path, segment, entryId]. */
  path: readonly string[];
  /** Path segment holding the entries (default 'items'; 'links' for basics). */
  segment?: string;
  items: T[];
  /** Singular noun shown to the user: "position", "school". */
  noun: string;
  /** Short summary for the entry heading, e.g. "Analyst, Acme". Empty while blank. */
  describe: (item: T) => string;
  create: () => T;
  /** Field focused after adding an entry. */
  firstField: string;
  edit: Edit<T[]>;
  max?: number;
  children: (item: T, ctx: { path: readonly string[]; update: Edit<T> }) => ReactNode;
};

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Entries of a section. Reordering uses Move up / Move down buttons, which work with mouse, touch and
 * keyboard (and are the single-pointer alternative WCAG 2.5.7 requires for any drag interaction).
 * After a move, focus returns to the same button; the new position is announced.
 */
export function ItemList<T extends { id: string }>({
  path,
  items,
  noun,
  describe,
  create,
  firstField,
  edit,
  max = ITEMS_MAX,
  segment = 'items',
  children,
}: ItemListProps<T>) {
  const { focusLater, announce } = useEditor();
  const addId = `${fieldDomId([...path, segment])}-add`;
  const full = items.length >= max;
  const Noun = capitalise(noun);

  const add = () => {
    if (full) return;
    const item = create();
    edit({ label: `Add ${noun}` }, (list) => [...list, item]);
    focusLater([fieldDomId([...path, segment, item.id, firstField])]);
  };
  const move = (item: T, index: number, delta: -1 | 1) => {
    edit({ label: `Move ${noun}` }, (list) => moveById(list, item.id, delta));
    announce(`Moved ${noun} to position ${index + 1 + delta} of ${items.length}.`);
    const id = fieldDomId([...path, segment, item.id]);
    focusLater(delta < 0 ? [`${id}-up`, `${id}-down`] : [`${id}-down`, `${id}-up`]);
  };
  const remove = (item: T, index: number) => {
    edit({ label: `Remove ${noun}` }, (list) => removeById(list, item.id));
    notify({ tone: 'info', title: `Removed ${noun} ${index + 1}`, description: 'Use Undo (Ctrl+Z) to bring it back.' });
    const neighbour = items[index + 1] ?? items[index - 1];
    focusLater(neighbour ? [`${fieldDomId([...path, segment, neighbour.id])}-heading`] : [addId]);
  };

  return (
    <div className="flex flex-col gap-4">
      {items.length === 0 ? <p className="text-ink-muted">Nothing added yet.</p> : null}
      {items.length > 0 ? (
        <ol className="flex flex-col gap-4">
          {items.map((item, i) => {
            const itemPath = [...path, segment, item.id];
            const id = fieldDomId(itemPath);
            const summary = describe(item);
            const update: Edit<T> = (meta, fn) => edit(meta, (list) => replaceById(list, item.id, fn));
            return (
              <li key={item.id}>
                {/* min-w-0: fieldsets default to min-content width, which would overflow narrow screens. */}
                <fieldset
                  aria-labelledby={`${id}-heading`}
                  className="flex min-w-0 flex-col gap-4 rounded-card border border-line-strong bg-canvas p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 id={`${id}-heading`} tabIndex={-1} className="min-w-0 pt-2 font-semibold text-ink outline-none">
                      {Noun} {i + 1}
                      {summary ? <span className="font-normal text-ink-muted">: {summary}</span> : null}
                    </h3>
                    <div className="flex gap-1">
                      <IconButton
                        id={`${id}-up`}
                        label={`Move ${noun} ${i + 1} up`}
                        icon={icons.up}
                        isDisabled={i === 0}
                        onPress={() => move(item, i, -1)}
                      />
                      <IconButton
                        id={`${id}-down`}
                        label={`Move ${noun} ${i + 1} down`}
                        icon={icons.down}
                        isDisabled={i === items.length - 1}
                        onPress={() => move(item, i, 1)}
                      />
                      <IconButton
                        id={`${id}-remove`}
                        label={`Remove ${noun} ${i + 1}`}
                        icon={icons.remove}
                        onPress={() => remove(item, i)}
                      />
                    </div>
                  </div>
                  {children(item, { path: itemPath, update })}
                </fieldset>
              </li>
            );
          })}
        </ol>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button id={addId} variant="secondary" isDisabled={full} onPress={add}>
          Add {noun}
        </Button>
        {full ? (
          <span className="text-sm text-ink-muted">
            Up to {max} {noun} entries.
          </span>
        ) : null}
      </div>
    </div>
  );
}
