/**
 * "Import a resume…" (Phase 6 M4): choose a PDF or DOCX, see what was found and what to check, then create a
 * new resume from it. The file is read on this device; nothing is saved until the user confirms.
 */
import type { ImportResult } from '@applymate/ats-engine';
import type { ResumeDocument } from '@applymate/resume-schema';
import { useState } from 'react';
import { Dialog as AriaDialog, FileTrigger, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { Button } from '../../components/ui/Button.tsx';
import { Notice } from '../../components/ui/Notice.tsx';

const FOUND_LABEL = { name: 'Name', email: 'Email', phone: 'Phone' } as const;
const FOUND_KEYS = ['name', 'email', 'phone'] as const;

export function ImportResume({ onCreate }: { onCreate: (doc: ResumeDocument) => Promise<void> }) {
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const read = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setError(null);
    setReading(true);
    try {
      const { readResumeFile } = await import('./readResumeFile.ts');
      setResult(await readResumeFile(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'This file could not be read.');
    } finally {
      setReading(false);
    }
  };

  const create = async () => {
    if (!result) return;
    setCreating(true);
    setCreateError(null);
    try {
      await onCreate(result.doc);
      setResult(null);
    } catch (e) {
      setCreateError(e instanceof Error ? e.message : 'The resume could not be created.');
    } finally {
      setCreating(false);
    }
  };

  const report = result?.report;
  return (
    <>
      <FileTrigger
        acceptedFileTypes={[
          'application/pdf',
          '.pdf',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          '.docx',
        ]}
        onSelect={(f) => void read(f)}
      >
        <Button variant="secondary" isPending={reading}>
          Import a resume…
        </Button>
      </FileTrigger>
      {error ? (
        <div role="alert" className="w-full">
          <Notice tone="danger" title="This file can’t be imported">
            {error} Nothing was saved.
          </Notice>
        </div>
      ) : null}

      <ModalOverlay
        isOpen={result !== null}
        onOpenChange={(open) => {
          if (!open && !creating) setResult(null);
        }}
        isDismissable={!creating}
        className="fixed inset-0 z-40 flex items-center justify-center bg-ink/50 p-4"
      >
        <Modal className="w-full max-w-xl rounded-card bg-canvas shadow-xl outline-none">
          <AriaDialog className="max-h-[85dvh] overflow-auto p-6 outline-none">
            <Heading slot="title" className="text-xl font-semibold text-ink">
              Review the import
            </Heading>
            {report ? (
              <div className="mt-3 flex flex-col gap-4 text-ink">
                <p className="text-sm text-ink-muted">
                  Read on this device from your file ({report.lineCount} lines). Nothing is saved until you create the
                  resume, and you can change everything afterwards.
                </p>
                <ul aria-label="Contact details found" className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  {FOUND_KEYS.map((k) => (
                    <li key={k} className="flex items-center gap-1.5">
                      <span aria-hidden="true" className={report.found[k] ? 'text-success' : 'text-warning'}>
                        {report.found[k] ? '✓' : '○'}
                      </span>
                      {FOUND_LABEL[k]} {report.found[k] ? 'found' : 'not found'}
                    </li>
                  ))}
                </ul>
                <div>
                  <h3 className="text-sm font-semibold">Sections found</h3>
                  {report.sections.length === 0 ? (
                    <p className="text-sm text-ink-muted">None.</p>
                  ) : (
                    <ul className="mt-1 list-disc pl-5 text-sm">
                      {report.sections.map((s, i) => (
                        <li key={i}>
                          {s.title} ({s.entries}{' '}
                          {s.kind === 'technicalSkills' || s.kind === 'softSkills'
                            ? 'skills'
                            : s.entries === 1
                              ? 'entry'
                              : 'entries'}
                          )
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Please check</h3>
                  <ul className="mt-1 list-disc pl-5 text-sm">
                    {report.review.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
                {createError ? (
                  <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm font-medium text-danger">
                    <span aria-hidden="true">× </span>
                    {createError}
                  </p>
                ) : null}
                <div className="flex flex-wrap justify-end gap-3">
                  <Button variant="secondary" onPress={() => setResult(null)} isDisabled={creating}>
                    Cancel
                  </Button>
                  <Button onPress={() => void create()} isPending={creating}>
                    Create resume from import
                  </Button>
                </div>
              </div>
            ) : null}
          </AriaDialog>
        </Modal>
      </ModalOverlay>
    </>
  );
}
