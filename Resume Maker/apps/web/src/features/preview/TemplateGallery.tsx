/**
 * Template gallery: every template previewed with the user's own content (Phase 4 roadmap), or with sample
 * content (an invented person) when the resume is still empty, so the layouts are visible from the start.
 * Thumbnails are the real PDFs' first pages, created one after another in the render worker.
 * Choosing a template applies it immediately (it can be undone); the dialog stays open to compare.
 */
import { TEMPLATES, type TemplateDefinition } from '@applymate/layout-engine';
import type { ResumeDocument } from '@applymate/resume-schema';
import { shortFresher } from '@applymate/resume-schema/fixtures';
import { lazy, Suspense, useEffect, useId, useMemo, useState } from 'react';
import { Dialog, DialogTrigger, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { Button } from '../../components/ui/Button.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import type { DocumentRenderer } from './renderClient.ts';

const PdfThumbnail = lazy(async () => ({ default: (await import('./PdfPages.tsx')).PdfThumbnail }));

const THUMB_WIDTH = 180;
const GROUPS: { category: TemplateDefinition['category']; title: string; note: string }[] = [
  {
    category: 'ats',
    title: 'ATS-safe templates',
    note: 'One column and standard headings: the most reliable choice for online application systems.',
  },
  {
    category: 'professional',
    title: 'Designed templates',
    note: 'More visual layouts. Some application systems read two-column layouts less reliably.',
  },
];

/** True when the resume has anything of the user's own to show (a name, headline or a section with content). */
export function hasOwnContent(doc: ResumeDocument): boolean {
  const b = doc.basics;
  if (b.fullName.trim() || b.headline?.trim()) return true;
  return doc.sections.some((s) => {
    if (!s.visible) return false;
    if ('items' in s) return s.items.length > 0;
    if ('groups' in s) return s.groups.some((g) => g.skills.length > 0);
    return s.content.some((r) => r.text.trim() !== '');
  });
}

/**
 * Sample content for previews (an invented person, from the test fixtures). Used only to draw thumbnails, with the
 * user's own page settings; it is never written into the user's resume.
 */
function sampleFor(doc: ResumeDocument): ResumeDocument {
  return { ...structuredClone(shortFresher), id: doc.id, settings: doc.settings };
}

/** Renders each template's PDF for the given content, one at a time. */
function useThumbnails(content: ResumeDocument, renderer: DocumentRenderer) {
  // Thumbnails are stored with the content they were drawn from, so switching content shows none until redrawn.
  type Thumbs = Record<string, Uint8Array | 'failed'>;
  const [thumbs, setThumbs] = useState<{ from: ResumeDocument; map: Thumbs }>({ from: content, map: {} });
  useEffect(() => {
    let cancelled = false;
    const put = (id: string, v: Uint8Array | 'failed') =>
      setThumbs((s) =>
        s.from === content ? { from: content, map: { ...s.map, [id]: v } } : { from: content, map: { [id]: v } },
      );
    void (async () => {
      for (const t of Object.values(TEMPLATES)) {
        if (cancelled) return;
        try {
          const bytes = await renderer.render({ ...content, templateId: t.id }, 'pdf');
          if (!cancelled) put(t.id, bytes);
        } catch {
          if (!cancelled) put(t.id, 'failed');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [renderer, content]);
  return thumbs.from === content ? thumbs.map : {};
}

function GalleryBody({
  creating,
  doc,
  renderer,
  onChoose,
}: {
  creating?: boolean;
  doc: ResumeDocument;
  renderer: DocumentRenderer;
  onChoose: (t: TemplateDefinition) => void;
}) {
  const ids = useId();
  // Content as it was when the gallery opened: thumbnails are made once, not on every edit.
  const [own] = useState(doc);
  const [useSample, setUseSample] = useState(() => !hasOwnContent(doc));
  const content = useMemo(() => (useSample ? sampleFor(own) : own), [useSample, own]);
  const thumbs = useThumbnails(content, renderer);
  return (
    <div className="flex flex-col gap-4">
      {!creating && (
        <label className="flex items-center gap-2 self-start text-sm text-ink">
          <input
            type="checkbox"
            checked={useSample}
            onChange={(e) => setUseSample(e.target.checked)}
            className="size-5 shrink-0 accent-primary"
          />
          Show previews with sample content
        </label>
      )}
      <p className="text-sm text-ink-muted" aria-live="polite">
        {useSample
          ? 'Previews show an invented example person so you can see each layout. Only the template is applied, not the sample text.'
          : 'Previews show your own details.'}
      </p>
      <fieldset className="flex flex-col gap-6">
        <legend className="sr-only">Template</legend>
        {GROUPS.map((g) => (
          <div key={g.category} className="flex flex-col gap-3">
            <div>
              <h3 className="text-lg font-semibold text-ink">{g.title}</h3>
              <p className="text-sm text-ink-muted">{g.note}</p>
            </div>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-4">
              {Object.values(TEMPLATES)
                .filter((t) => t.category === g.category)
                .map((t) => {
                  const id = `${ids}-${t.id}`;
                  const thumb = thumbs[t.id];
                  const selected = doc.templateId === t.id;
                  return (
                    <li key={t.id}>
                      <label
                        htmlFor={id}
                        className={`flex h-full cursor-pointer flex-col gap-2 rounded-card border-2 p-3 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-focus ${
                          selected
                            ? 'border-primary bg-primary-subtle'
                            : 'border-line-subtle bg-canvas hover:border-line-strong'
                        }`}
                      >
                        <div className="flex min-h-[14rem] items-start justify-center rounded-control bg-surface-sunken p-2">
                          {thumb instanceof Uint8Array ? (
                            <Suspense fallback={<Spinner label={`Creating preview of ${t.name}`} size="sm" />}>
                              <PdfThumbnail bytes={thumb} widthPx={THUMB_WIDTH} />
                            </Suspense>
                          ) : thumb === 'failed' ? (
                            <span className="self-center text-sm text-ink-muted">Preview unavailable</span>
                          ) : (
                            <span className="self-center">
                              <Spinner label={`Creating preview of ${t.name}`} size="sm" />
                            </span>
                          )}
                        </div>
                        <span className="flex items-center gap-2">
                          <input
                            type="radio"
                            id={id}
                            name={`${ids}-template`}
                            value={t.id}
                            checked={selected}
                            onChange={() => onChoose(t)}
                            aria-describedby={`${id}-desc`}
                            className="size-5 shrink-0 accent-primary"
                          />
                          <span className="font-semibold text-ink">{t.name}</span>
                          {selected ? <span className="text-sm text-primary">(in use)</span> : null}
                        </span>
                        <span id={`${id}-desc`} className="text-sm text-ink-muted">
                          {t.description}
                        </span>
                      </label>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </fieldset>
    </div>
  );
}

export function TemplateGallery(props: {
  creating?: boolean;
  doc: ResumeDocument;
  renderer: DocumentRenderer;
  onChoose: (t: TemplateDefinition) => void;
}) {
  return (
    <DialogTrigger>
      <Button variant="secondary" className="self-start">
        Choose a template…
      </Button>
      <ModalOverlay isDismissable className="fixed inset-0 z-40 flex items-center justify-center bg-ink/50 sm:p-4">
        <Modal className="h-dvh w-full max-w-6xl bg-canvas outline-none sm:h-[90dvh] sm:rounded-card sm:shadow-xl">
          <Dialog aria-label="Choose a template" className="flex h-full flex-col outline-none">
            {({ close }) => (
              <>
                <div className="flex items-center justify-between gap-3 border-b border-line-subtle px-4 py-2">
                  <Heading slot="title" className="text-lg font-semibold text-ink">
                    Choose a template
                  </Heading>
                  <Button onPress={close}>Done</Button>
                </div>
                <p className="px-4 pt-3 text-sm text-ink-muted">
                  {props.creating
                    ? 'Select a layout, then choose Done. You can change it later in Design.'
                    : 'Your choice applies straight away and can be undone.'}
                </p>
                <div className="min-h-0 flex-1 overflow-auto p-4">
                  <GalleryBody {...props} />
                </div>
              </>
            )}
          </Dialog>
        </Modal>
      </ModalOverlay>
    </DialogTrigger>
  );
}
