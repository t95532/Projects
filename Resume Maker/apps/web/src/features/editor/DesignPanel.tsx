/** Template and page settings for one resume (Phase 4). Changes are undoable and autosaved. */
import { TEMPLATES } from '@applymate/layout-engine';
import type { ResumeDocument, ResumeSettings } from '@applymate/resume-schema';
import { useId } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import type { ChangeMeta } from './context.ts';
import { NativeSelectField, type NativeOption } from './fields.tsx';
import type { DocumentRenderer } from '../preview/renderClient.ts';
import { TemplateGallery } from '../preview/TemplateGallery.tsx';

type Change = (meta: ChangeMeta, fn: (d: ResumeDocument) => ResumeDocument) => void;

const PAGE_SIZES: NativeOption[] = [
  { value: 'A4', label: 'A4 (most countries)' },
  { value: 'Letter', label: 'US Letter (US, Canada)' },
];
const MARGINS: NativeOption[] = [
  { value: 'narrow', label: 'Narrow' },
  { value: 'normal', label: 'Normal' },
  { value: 'wide', label: 'Wide' },
];
const SCALES: NativeOption[] = [
  { value: '0.9', label: 'Smaller (90%)' },
  { value: '0.95', label: 'Slightly smaller (95%)' },
  { value: '1', label: 'Normal (100%)' },
  { value: '1.05', label: 'Slightly larger (105%)' },
  { value: '1.1', label: 'Larger (110%)' },
];
const DATE_FORMATS: NativeOption[] = [
  { value: 'MMM YYYY', label: 'Jan 2024' },
  { value: 'MM/YYYY', label: '01/2024' },
  { value: 'YYYY', label: '2024' },
];

const pick = <T extends string>(list: readonly T[], v: string): T | undefined => list.find((x) => x === v);

export function DesignPanel({
  doc,
  change,
  renderer,
}: {
  doc: ResumeDocument;
  change: Change;
  renderer: DocumentRenderer;
}) {
  const ids = useId();
  const current = TEMPLATES[doc.templateId];
  const s = doc.settings;
  const set = (label: string, patch: Partial<ResumeSettings>, key?: string) =>
    change(key ? { label, key } : { label }, (d) => ({ ...d, settings: { ...d.settings, ...patch } }));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2 rounded-card bg-primary-subtle p-4">
        <h3 className="font-semibold text-ink">Template</h3>
        <p className="text-ink">
          <span className="font-medium">{current?.name ?? doc.templateId}</span>
          {current ? (
            <span className="ml-2 rounded-control bg-surface-sunken px-2 py-0.5 text-sm text-ink-muted">
              {current.category === 'ats' ? 'ATS-safe' : 'Designed'}
            </span>
          ) : null}
        </p>
        {current ? <p className="text-sm text-ink-muted">{current.description}</p> : null}
        <TemplateGallery
          doc={doc}
          renderer={renderer}
          onChoose={(t) => change({ label: `Use template ${t.name}` }, (d) => ({ ...d, templateId: t.id }))}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <h3 className="font-semibold text-ink sm:col-span-2">Page layout</h3>
        <NativeSelectField
          id={`${ids}-size`}
          label="Page size"
          value={s.pageSize}
          options={PAGE_SIZES}
          onChange={(v) => {
            const pageSize = pick(['A4', 'Letter'] as const, v);
            if (pageSize) set('Change page size', { pageSize });
          }}
        />
        <NativeSelectField
          id={`${ids}-margins`}
          label="Margins"
          value={s.margins}
          options={MARGINS}
          onChange={(v) => {
            const margins = pick(['narrow', 'normal', 'wide'] as const, v);
            if (margins) set('Change margins', { margins });
          }}
        />
        <h3 className="border-t border-line-subtle pt-4 font-semibold text-ink sm:col-span-2">Text and colour</h3>
        <NativeSelectField
          id={`${ids}-scale`}
          label="Text size"
          value={String(s.fontScale)}
          options={SCALES}
          onChange={(v) => set('Change text size', { fontScale: Number(v) })}
        />
        <NativeSelectField
          id={`${ids}-dates`}
          label="Date format"
          value={s.dateFormat}
          options={DATE_FORMATS}
          onChange={(v) => {
            const dateFormat = pick(['MMM YYYY', 'MM/YYYY', 'YYYY'] as const, v);
            if (dateFormat) set('Change date format', { dateFormat });
          }}
        />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${ids}-accent`} className="text-sm font-semibold text-ink">
            Accent colour
          </label>
          <input
            id={`${ids}-accent`}
            type="color"
            value={s.accentColor ?? '#1f3a5f'}
            onChange={(e) => {
              const v = e.target.value;
              // Dragging in the colour picker is one undo step.
              if (/^#[0-9a-fA-F]{6}$/.test(v)) set('Change accent colour', { accentColor: v }, 'settings.accentColor');
            }}
            aria-describedby={`${ids}-accent-note`}
            className="h-11 w-20 cursor-pointer rounded-control border border-line-strong bg-canvas p-1 focus:outline-3 focus:outline-solid focus:outline-focus"
          />
        </div>
        <Button
          variant="ghost"
          isDisabled={s.accentColor === undefined}
          onPress={() => set('Use the template colour', { accentColor: undefined })}
        >
          Use the template’s colour
        </Button>
        <p id={`${ids}-accent-note`} className="w-full text-sm text-ink-muted">
          {s.accentColor ? `Custom colour ${s.accentColor}.` : 'Using the template’s own colour.'} Headings and lines
          use it; body text stays dark for readability.
        </p>
      </div>
    </div>
  );
}
