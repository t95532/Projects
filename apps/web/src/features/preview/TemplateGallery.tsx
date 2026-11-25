/**
 * Template gallery: every template previewed with the user's own content (Phase 4 roadmap).
 * Thumbnails are the real PDFs' first pages, created one after another in the render worker.
 * Choosing a template applies it immediately (it can be undone); the dialog stays open to compare.
 */
import { TEMPLATES, type TemplateDefinition } from '@applymate/layout-engine';
import type { ResumeDocument } from '@applymate/resume-schema';
import { lazy, Suspense, useEffect, useId, useState } from 'react';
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

/** Renders each template's PDF for the given resume, one at a time. */
function useThumbnails(doc: ResumeDocument, renderer: DocumentRenderer) {
  // The content when the gallery opened: thumbnails are made once, not on every edit.
  const [content] = useState(doc);
  const [thumbs, setThumbs] = useState<Record<string, Uint8Array | 'failed'>>({});
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      for (const t of Object.values(TEMPLATES)) {
        if (cancelled) return;
        try {
          const bytes = await renderer.render({ ...content, templateId: t.id }, 'pdf');
          if (!cancelled) setThumbs((m) => ({ ...m, [t.id]: bytes }));
        } catch {
          if (!cancelled) setThumbs((m) => ({ ...m, [t.id]: 'failed' }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [renderer, content]);
  return thumbs;
}

function GalleryBody({
  doc,
  renderer,
  onChoose,
}: {
  doc: ResumeDocument;
  renderer: DocumentRenderer;
  onChoose: (t: TemplateDefinition) => void;
}) {
  const ids = useId();
  const thumbs = useThumbnails(doc, renderer);
  return (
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
  );
}

export function TemplateGallery(props: {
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
                  Each preview uses your own details. Your choice applies straight away and can be undone.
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
