import { lazy, Suspense } from 'react';
import { Button as Trigger, DialogTrigger } from 'react-aria-components';
import { Dialog } from '../../components/ui/Dialog.tsx';

const ExamplePreview = lazy(async () => ({ default: (await import('./ExamplePreview.tsx')).ExamplePreview }));

/** Ids are read by sampleResume (Starters.ts), which loads with the preview. */
const starters = [
  { id: 'fresher', label: 'Fresher · Software engineer' },
  { id: 'senior', label: 'Experienced · Data engineering' },
  { id: 'operations', label: 'Operations coordinator' },
  { id: 'switch', label: 'Career change · Finance to analytics' },
];

/**
 * Part of the home page's first render, not loaded later: when it arrived late it pushed the links below it down
 * (676 px on a phone), and a click in progress missed them.
 */
export function ResumeExamples() {
  return (
    <section id="examples" tabIndex={-1} aria-labelledby="examples-heading">
      <div className="heading">
        <h2 id="examples-heading">Resume examples</h2>
        <p>Read a full example, then make a copy to edit.</p>
      </div>
      <div className="flex flex-wrap gap-4">
        {starters.map((example) => (
          <DialogTrigger key={example.id}>
            <Trigger className="group flex min-h-32 min-w-0 flex-1 basis-80 flex-col items-start justify-between gap-4 rounded-2xl border border-line-subtle bg-surface p-5 text-left hover:border-primary hover:bg-primary-subtle">
              <span className="text-lg font-semibold text-ink">{example.label}</span>
              <span className="text-sm font-semibold text-primary group-hover:underline">Preview example ↗</span>
            </Trigger>
            <Dialog wide title={example.label}>
              {({ close }) => (
                <Suspense fallback={<output>Loading example…</output>}>
                  <ExamplePreview example={example} close={close} />
                </Suspense>
              )}
            </Dialog>
          </DialogTrigger>
        ))}
      </div>
    </section>
  );
}
