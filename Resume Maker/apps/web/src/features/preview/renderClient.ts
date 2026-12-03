/** Creates documents through the render worker. One worker per editor; created on first use. */
import type { ResumeDocument } from '@applymate/resume-schema';
import { isRenderReply, type RenderFormat } from './renderProtocol.ts';

/** A request replaced by a newer one with the same key before it started (not an error to show). */
export class RenderCancelledError extends Error {
  constructor() {
    super('Replaced by a newer request.');
    this.name = 'RenderCancelledError';
  }
}

export type DocumentRenderer = {
  /** `key`: requests with the same key supersede each other (see renderProtocol.enqueue). */
  render(resume: ResumeDocument, format: RenderFormat, opts?: { key?: string }): Promise<Uint8Array>;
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
      else p.reject(r.cancelled ? new RenderCancelledError() : new Error(r.message));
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
    render(resume, format, opts = {}) {
      const id = nextId++;
      return new Promise<Uint8Array>((resolve, reject) => {
        pending.set(id, { resolve, reject });
        const message = opts.key === undefined ? { id, format, resume } : { id, format, resume, key: opts.key };
        // oxlint-disable-next-line unicorn/require-post-message-target-origin -- dedicated worker, not a window
        getWorker().postMessage(message);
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
