/** Creates documents through the render worker. One worker per editor; created on first use. */
import type { ResumeDocument } from '@applymate/resume-schema';
import { isRenderReply, type RenderFormat } from './renderProtocol.ts';

export type DocumentRenderer = {
  render(resume: ResumeDocument, format: RenderFormat): Promise<Uint8Array>;
  dispose(): void;
};

export function createWorkerRenderer(): DocumentRenderer {
  let worker: Worker | undefined;
  let nextId = 1;
  const pending = new Map<number, { resolve: (b: Uint8Array) => void; reject: (e: Error) => void }>();

  const failAll = (message: string) => {
    for (const p of pending.values()) p.reject(new Error(message));
    pending.clear();
  };

  const getWorker = () => {
    if (worker) return worker;
    const w = new Worker(new URL('./renderWorker.ts', import.meta.url), { type: 'module' });
    w.addEventListener('message', (e: MessageEvent<unknown>) => {
      const r: unknown = e.data;
      if (!isRenderReply(r)) return;
      const p = pending.get(r.id);
      if (!p) return;
      pending.delete(r.id);
      if (r.ok) p.resolve(r.bytes);
      else p.reject(new Error(r.message));
    });
    w.addEventListener('error', (e) => {
      failAll(e.message || 'The document renderer stopped unexpectedly.');
      w.terminate();
      worker = undefined;
    });
    worker = w;
    return w;
  };

  return {
    render(resume, format) {
      const id = nextId++;
      return new Promise<Uint8Array>((resolve, reject) => {
        pending.set(id, { resolve, reject });
        // oxlint-disable-next-line unicorn/require-post-message-target-origin -- dedicated worker, not a window
        getWorker().postMessage({ id, format, resume });
      });
    },
    dispose() {
      failAll('Closed.');
      worker?.terminate();
      worker = undefined;
    },
  };
}

/**
 * "Asha Rao – Resume.pdf"; falls back to the resume name. Characters invalid in Windows/macOS file names
 * are removed (control characters cannot occur: the schema rejects them).
 */
export function documentFileName(resume: ResumeDocument, format: RenderFormat): string {
  const base = (resume.basics.fullName.trim() || resume.title.trim() || 'Resume').replace(/[\\/:*?"<>|]/g, '');
  return `${base.slice(0, 80)} – Resume.${format}`;
}
