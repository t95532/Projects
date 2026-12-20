import { checkResume, type ResumeDocument } from '@applymate/resume-schema';
import { useEffect, useState } from 'react';
import type { LocalStore } from '../../repositories/local/store.ts';
import { createWorkerRenderer } from '../preview/renderClient.ts';
import { PreviewPanel } from '../preview/PreviewPanel.tsx';

export function LibraryPreview({ store, id }: { store: LocalStore; id: string }) {
  const [renderer] = useState(createWorkerRenderer);
  const [doc, setDoc] = useState<ResumeDocument>();
  const [failed, setFailed] = useState(false);
  useEffect(() => () => renderer.dispose(), [renderer]);
  useEffect(() => {
    let active = true;
    const refresh = () => {
      if (!active) return;
      setDoc(undefined);
      setFailed(false);
      const version = ++request;
      void store.resumes.get(id).then(
        (value) => {
          if (active && version === request) {
            setDoc(value);
            setFailed(!value);
          }
        },
        () => {
          if (active && version === request) setFailed(true);
        },
      );
    };
    let request = 0;
    refresh();
    const unsubscribe = store.bus.subscribe((e) => {
      if (e.type === 'erased' || e.type === 'cleared' || (e.table === 'resumes' && e.id === id)) refresh();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [store, id]);
  if (failed) return <p role="alert">This resume is unavailable. Close the preview and check My resumes.</p>;
  return doc ? (
    <PreviewPanel
      key={doc.revision}
      doc={doc}
      renderer={renderer}
      blockingProblems={checkResume(doc).filter((i) => i.severity === 'error').length}
    />
  ) : (
    <output>Loading resume…</output>
  );
}
