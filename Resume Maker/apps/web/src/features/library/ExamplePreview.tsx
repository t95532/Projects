import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import type { ResumeDocument } from '@applymate/resume-schema';
import { requestPersistenceOnce, useStoreControl } from '../../app/StoreProvider.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { notify } from '../../components/ui/Toast.tsx';
import { OutlineView } from '../preview/OutlineView.tsx';
import { sampleResume } from './Starters.ts';

type Example = { id: string; label: string };

/** The content of an example dialog. Loaded when one is opened: it needs the resume schemas and the outline view. */
export function ExamplePreview({ example, close }: { example: Example; close: () => void }) {
  const [doc, setDoc] = useState<ResumeDocument>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { acquire } = useStoreControl();
  useEffect(() => {
    let active = true;
    void sampleResume(example.id, example.label).then(
      (value) => {
        if (active) setDoc(value);
      },
      () => {
        if (active) setError('Unable to load this example. Close and reopen it to try again.');
      },
    );
    return () => {
      active = false;
    };
  }, [example]);
  async function copyExample() {
    if (!doc || busy) return;
    setBusy(true);
    setError('');
    try {
      const store = await acquire();
      await store.resumes.create(doc);
      void requestPersistenceOnce(store);
      notify({
        tone: 'success',
        title: 'Created an editable copy',
        description: 'Replace the fictional details before applying.',
      });
      close();
      void navigate('/resumes/' + doc.id);
    } catch {
      setError('Could not save the example. Check your browser storage in My resumes.');
      setBusy(false);
    }
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="secondary" onPress={close} isDisabled={busy}>
          Close
        </Button>
        <Button onPress={() => void copyExample()} isDisabled={!doc} isPending={busy}>
          Use this example
        </Button>
      </div>
      <p className="my-4 text-sm text-ink-muted">
        This example contains fictional details. You can edit your copy without changing your profile.
      </p>
      {error && <p role="alert">{error}</p>}
      {doc ? (
        <div className="rounded-card border border-line-subtle bg-surface p-4">
          <OutlineView resume={doc} />
        </div>
      ) : (
        !error && <output>Loading example…</output>
      )}
    </>
  );
}
