/**
 * Editor field components. Each one cleans its input (docOps.cleanText) so the document always passes
 * storage validation, reports changes with a ChangeMeta for undo/redo, and shows content checks inline.
 */
import type { Bullet, DateRange, PartialDate } from '@applymate/resume-schema';
import { newId } from '@applymate/resume-schema';
import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import { IconButton, icons } from '../../components/ui/IconButton.tsx';
import { TextField } from '../../components/ui/TextField.tsx';
import { useEditor, useFieldIssue, type ChangeMeta, type Edit } from './context.ts';
import {
  cleanText,
  formatList,
  hasFormatting,
  insertAfter,
  LIST_ITEM_MAX,
  moveById,
  parseList,
  parsePartialDate,
  plainToRich,
  removeById,
  replaceById,
  richToPlain,
  YEAR_MAX,
  YEAR_MIN,
} from './docOps.ts';
import { fieldDomId } from './issues.ts';

const nativeControlClass =
  'w-full min-h-11 rounded-control border border-line-strong bg-canvas px-3 py-2 text-base text-ink ' +
  'outline-none focus:outline-3 focus:outline-solid focus:outline-focus focus:outline-offset-1 ' +
  'aria-[invalid=true]:border-2 aria-[invalid=true]:border-danger';
const labelClass = 'text-sm font-semibold text-ink';

function InlineError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-1.5 text-sm font-medium text-danger">
      <span aria-hidden="true" className="font-bold">
        ×
      </span>
      <span>
        <span className="sr-only">Error: </span>
        {children}
      </span>
    </p>
  );
}

function InlineWarning({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-1.5 text-sm font-medium text-warning">
      <span aria-hidden="true" className="font-bold">
        !
      </span>
      <span>
        <span className="sr-only">Warning: </span>
        {children}
      </span>
    </p>
  );
}

// ── Text ────────────────────────────────────────────────────────────
type EditorTextFieldProps = {
  path: readonly string[];
  label: string;
  value: string | undefined;
  /** Schema length limit. */
  max: number;
  onChange: (value: string, meta: ChangeMeta) => void;
  multiline?: boolean;
  rows?: number;
  description?: string;
  isRequired?: boolean;
  type?: 'text' | 'email' | 'tel' | 'url';
  autoComplete?: string;
  placeholder?: string;
  onKeyDown?: (e: KeyboardEvent) => void;
};

export function EditorTextField({
  path,
  label,
  value,
  max,
  onChange,
  multiline = false,
  ...rest
}: EditorTextFieldProps) {
  const f = useFieldIssue(path);
  return (
    <TextField
      {...rest}
      label={label}
      id={f.id}
      value={value ?? ''}
      maxLength={max}
      multiline={multiline}
      onChange={(v) => onChange(cleanText(v, max, multiline), { label: `Edit ${label.toLowerCase()}`, key: f.key })}
      onBlur={f.onBlur}
      isInvalid={f.error !== undefined}
      {...(f.error ? { errorMessage: f.error } : {})}
      warning={f.warning}
    />
  );
}

// ── Native select (robust on mobile; avoids R11 in Firefox) ─────────
export type NativeOption = { value: string; label: string };

export function NativeSelectField({
  id,
  label,
  value,
  options,
  onChange,
  description,
}: {
  id: string;
  label: string;
  value: string;
  options: readonly NativeOption[];
  onChange: (value: string) => void;
  description?: string;
}) {
  const descId = `${id}-desc`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {description ? (
        <p id={descId} className="text-sm text-ink-muted">
          {description}
        </p>
      ) : null}
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={description ? descId : undefined}
        className={nativeControlClass}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

// ── Dates ───────────────────────────────────────────────────────────
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_OPTIONS: NativeOption[] = [
  { value: '', label: 'No month' },
  ...MONTHS.map((m, i) => ({ value: String(i + 1), label: m })),
];

const sameDate = (a: PartialDate | undefined, b: PartialDate | undefined) =>
  a?.year === b?.year && a?.month === b?.month;
const yearText = (d: PartialDate | undefined) => (d ? String(d.year) : '');
const monthText = (d: PartialDate | undefined) => (d?.month ? String(d.month) : '');

/**
 * Month + year. Keeps what the user typed locally; commits only complete, valid dates, so a half-typed
 * year ("20") never reaches storage. Undo/redo (a new `value` from outside) replaces the local text.
 */
export function PartialDateField({
  idBase,
  legend,
  value,
  onChange,
  onBlur,
  warning,
}: {
  idBase: string;
  legend: string;
  value: PartialDate | undefined;
  onChange: (value: PartialDate | undefined) => void;
  onBlur?: () => void;
  warning?: string | undefined;
}) {
  const [year, setYear] = useState(yearText(value));
  const [month, setMonth] = useState(monthText(value));
  const [prev, setPrev] = useState(value);
  const [blurred, setBlurred] = useState(false);
  if (!sameDate(prev, value)) {
    setPrev(value);
    setYear(yearText(value));
    setMonth(monthText(value));
  }

  const commit = (y: string, m: string) => {
    setYear(y);
    setMonth(m);
    const parsed = parsePartialDate(y, m);
    if (parsed !== null && !sameDate(parsed, value)) {
      setPrev(parsed);
      onChange(parsed);
    }
  };

  const parsed = parsePartialDate(year, month);
  const error =
    blurred && parsed === null
      ? year.trim() === ''
        ? 'Add the year, or set the month to “No month”.'
        : `Enter a 4-digit year from ${YEAR_MIN} to ${YEAR_MAX}.`
      : undefined;
  const errorId = `${idBase}-error`;
  const warningId = `${idBase}-warning`;
  const describedBy = [error ? errorId : null, warning ? warningId : null].filter(Boolean).join(' ') || undefined;
  const blur = () => {
    setBlurred(true);
    onBlur?.();
  };

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className={labelClass}>{legend}</legend>
      <div className="flex flex-wrap gap-3">
        <div className="flex w-36 flex-col gap-1">
          <label htmlFor={`${idBase}-month`} className="text-sm text-ink-muted">
            Month
          </label>
          <select
            id={`${idBase}-month`}
            value={month}
            onChange={(e) => commit(year, e.target.value)}
            onBlur={blur}
            className={nativeControlClass}
          >
            {MONTH_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex w-28 flex-col gap-1">
          <label htmlFor={`${idBase}-year`} className="text-sm text-ink-muted">
            Year
          </label>
          <input
            id={`${idBase}-year`}
            value={year}
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            placeholder="YYYY"
            onChange={(e) => commit(e.target.value.replace(/\D/g, ''), month)}
            onBlur={blur}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={`${nativeControlClass} placeholder:text-ink-muted`}
          />
        </div>
      </div>
      {error ? <InlineError id={errorId}>{error}</InlineError> : null}
      {warning ? <InlineWarning id={warningId}>{warning}</InlineWarning> : null}
    </fieldset>
  );
}

/** Start/end dates with a "current" checkbox. Optional ranges are removed when both dates are empty. */
export function DateRangeField({
  path,
  value,
  onChange,
  optional = false,
  currentLabel = 'I currently do this',
}: {
  path: readonly string[];
  value: DateRange | undefined;
  onChange: (value: DateRange | undefined, meta: ChangeMeta) => void;
  optional?: boolean;
  currentLabel?: string;
}) {
  const f = useFieldIssue(path);
  const range: DateRange = value ?? {};
  const current = range.end === 'present';
  const set = (label: string, next: DateRange) => {
    const empty = next.start === undefined && next.end === undefined;
    onChange(optional && empty ? undefined : next, { label, key: f.key });
  };
  return (
    <div id={f.id} className="flex flex-col gap-3 rounded-control border border-line-subtle p-3">
      <PartialDateField
        idBase={`${f.id}-start`}
        legend="Start date"
        value={range.start}
        onChange={(start) => set('Edit start date', { ...range, start })}
        onBlur={f.onBlur}
      />
      <Checkbox
        isSelected={current}
        onChange={(on) =>
          set(on ? 'Mark as current' : 'Unmark as current', { ...range, end: on ? 'present' : undefined })
        }
      >
        {currentLabel}
      </Checkbox>
      {current ? null : (
        <PartialDateField
          idBase={`${f.id}-end`}
          legend="End date"
          value={range.end === 'present' ? undefined : range.end}
          onChange={(end) => set('Edit end date', { ...range, end })}
          onBlur={f.onBlur}
          warning={f.warning}
        />
      )}
    </div>
  );
}

/** A single date (certifications, achievements, publications). */
export function SingleDateField({
  path,
  legend,
  value,
  onChange,
}: {
  path: readonly string[];
  legend: string;
  value: PartialDate | undefined;
  onChange: (value: PartialDate | undefined, meta: ChangeMeta) => void;
}) {
  const f = useFieldIssue(path);
  return (
    <div id={f.id}>
      <PartialDateField
        idBase={f.id}
        legend={legend}
        value={value}
        onChange={(d) => onChange(d, { label: `Edit ${legend.toLowerCase()}`, key: f.key })}
        onBlur={f.onBlur}
      />
    </div>
  );
}

// ── Comma-separated lists ───────────────────────────────────────────
const sameList = (a: readonly string[], b: readonly string[]) => a.join('\u0000') === b.join('\u0000');

/** Skills / technologies typed as "Python, SQL, Excel". Keeps the typed text; commits the parsed list. */
export function ListField({
  path,
  label,
  description,
  value,
  max,
  onChange,
}: {
  path: readonly string[];
  label: string;
  description: string;
  value: readonly string[];
  max: number;
  onChange: (value: string[], meta: ChangeMeta) => void;
}) {
  const f = useFieldIssue(path);
  const [text, setText] = useState(formatList(value));
  const [prev, setPrev] = useState<readonly string[]>(value);
  if (!sameList(prev, value)) {
    setPrev(value);
    setText(formatList(value));
  }
  const typed = parseList(text);
  const error =
    typed.length > max
      ? `Up to ${max} items. Only the first ${max} are kept.`
      : typed.some((s) => s.length > LIST_ITEM_MAX)
        ? `Each item can be up to ${LIST_ITEM_MAX} characters. Longer items are shortened.`
        : undefined;
  return (
    <TextField
      label={label}
      description={description}
      id={f.id}
      value={text}
      onChange={(raw) => {
        const t = cleanText(raw.replace(/\r?\n/g, ', '), 5000);
        setText(t);
        const items = parseList(t)
          .slice(0, max)
          .map((s) => s.slice(0, LIST_ITEM_MAX));
        if (sameList(items, value)) return;
        setPrev(items);
        onChange(items, { label: `Edit ${label.toLowerCase()}`, key: f.key });
      }}
      onBlur={f.onBlur}
      isInvalid={error !== undefined}
      {...(error ? { errorMessage: error } : {})}
    />
  );
}

// ── Rich text as plain text ─────────────────────────────────────────
const FORMATTING_NOTE =
  'This text has formatting (bold, italic or a link) that the editor cannot show yet. Editing it keeps the words but removes the formatting.';

export function RichTextField({
  path,
  label,
  value,
  max,
  rows = 4,
  description,
  onChange,
  onKeyDown,
}: {
  path: readonly string[];
  label: string;
  value: Bullet['content'] | undefined;
  max: number;
  rows?: number;
  description?: string;
  onChange: (value: Bullet['content'], meta: ChangeMeta) => void;
  onKeyDown?: (e: KeyboardEvent) => void;
}) {
  const note = hasFormatting(value) ? FORMATTING_NOTE : undefined;
  const desc = [description, note].filter(Boolean).join(' ');
  return (
    <EditorTextField
      path={path}
      label={label}
      value={richToPlain(value)}
      max={max}
      multiline
      rows={rows}
      {...(desc ? { description: desc } : {})}
      {...(onKeyDown ? { onKeyDown } : {})}
      onChange={(v, meta) => onChange(plainToRich(v), meta)}
    />
  );
}

// ── Bullet points ───────────────────────────────────────────────────
export const BULLETS_MAX = 30;
const BULLET_MAX_CHARS = 1000;

export function BulletsField({
  path,
  bullets,
  edit,
}: {
  /** Path of the entry that owns the bullets. */
  path: readonly string[];
  bullets: Bullet[];
  edit: Edit<Bullet[]>;
}) {
  const { focusLater, announce } = useEditor();
  const groupId = useId();
  const addId = `${fieldDomId(path)}-add-bullet`;
  const bulletId = (b: Bullet) => fieldDomId([...path, 'bullets', b.id]);
  const full = bullets.length >= BULLETS_MAX;

  const add = (afterId?: string) => {
    if (full) return;
    const b: Bullet = { id: newId(), content: [], origin: 'user' };
    edit({ label: 'Add bullet point' }, (list) => (afterId ? insertAfter(list, afterId, b) : [...list, b]));
    focusLater([bulletId(b)]);
  };
  const move = (b: Bullet, index: number, delta: -1 | 1) => {
    edit({ label: 'Move bullet point' }, (list) => moveById(list, b.id, delta));
    announce(`Moved bullet point to position ${index + 1 + delta} of ${bullets.length}.`);
    const id = bulletId(b);
    focusLater(delta < 0 ? [`${id}-up`, `${id}-down`] : [`${id}-down`, `${id}-up`]);
  };
  const remove = (b: Bullet, index: number) => {
    edit({ label: 'Remove bullet point' }, (list) => removeById(list, b.id));
    announce(`Removed bullet point ${index + 1}. Use Undo to restore it.`);
    const neighbour = bullets[index + 1] ?? bullets[index - 1];
    focusLater(neighbour ? [bulletId(neighbour)] : [addId]);
  };

  return (
    <fieldset aria-describedby={`${groupId}-hint`} className="flex flex-col gap-3">
      <legend className={labelClass}>Bullet points</legend>
      <p id={`${groupId}-hint`} className="-mt-1 text-sm text-ink-muted">
        One achievement or responsibility per bullet. Press Enter to start a new bullet.
      </p>
      {bullets.length > 0 ? (
        <ol className="flex flex-col gap-3">
          {bullets.map((b, i) => {
            const id = bulletId(b);
            return (
              <li key={b.id} className="flex flex-col gap-2 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1">
                  <RichTextField
                    path={[...path, 'bullets', b.id]}
                    label={`Bullet ${i + 1}`}
                    value={b.content}
                    max={BULLET_MAX_CHARS}
                    rows={2}
                    onChange={(content, meta) =>
                      edit(meta, (list) => replaceById(list, b.id, (x) => ({ ...x, content })))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        add(b.id);
                      }
                    }}
                  />
                </div>
                <div className="flex gap-1 sm:pt-7">
                  <IconButton
                    id={`${id}-up`}
                    label={`Move bullet ${i + 1} up`}
                    icon={icons.up}
                    variant="ghost"
                    isDisabled={i === 0}
                    onPress={() => move(b, i, -1)}
                  />
                  <IconButton
                    id={`${id}-down`}
                    label={`Move bullet ${i + 1} down`}
                    icon={icons.down}
                    variant="ghost"
                    isDisabled={i === bullets.length - 1}
                    onPress={() => move(b, i, 1)}
                  />
                  <IconButton
                    id={`${id}-remove`}
                    label={`Remove bullet ${i + 1}`}
                    icon={icons.remove}
                    variant="ghost"
                    onPress={() => remove(b, i)}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button id={addId} variant="secondary" isDisabled={full} onPress={() => add()}>
          Add bullet point
        </Button>
        {full ? <span className="text-sm text-ink-muted">Up to {BULLETS_MAX} bullet points.</span> : null}
      </div>
    </fieldset>
  );
}
