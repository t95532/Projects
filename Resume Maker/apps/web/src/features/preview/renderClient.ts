/** Creates documents through the render worker. One worker per editor; created on first use. */
import type { ResumeDocument } from '@applymate/resume-schema';
import { isRenderReply, isRenderStarted, type RenderFormat, type RenderRequest } from './renderProtocol.ts';

/** A request replaced by a newer one with the same key before it started (not an error to show). */
export class RenderCancelledError extends Error {
  constructor() {
    super('Replaced by a newer request.');
    this.name = 'RenderCancelledError';
  }
}

/** A request that ran longer than the time limit and was stopped (Phase 9 M4). */
export class RenderTimeoutError extends Error {
  constructor(format: RenderFormat, seconds: number) {
    super(
      `Creating the ${format === 'pdf' ? 'PDF' : 'Word file'} took longer than ${seconds} seconds, so it was stopped. Your resume is not affected. Try again; if it happens again, a very long resume or an older device may be the cause.`,
    );
    this.name = 'RenderTimeoutError';
  }
}

/**
 * Longest a single request may run once the worker has started it. A two-page PDF takes about 0.8 s on a low-end
 * laptop and the longest test resume (five pages) about 2 s, so 20 s only stops a request that is stuck. A stuck
 * request would otherwise hold the worker's queue, and every later preview and download would wait forever.
 */
export const RENDER_TIME_LIMIT_MS = 20_000;

export type DocumentRenderer = {
  /** `key`: requests with the same key supersede each other (see renderProtocol.enqueue). */
  render(resume: ResumeDocument, format: RenderFormat, opts?: { key?: string }): Promise<Uint8Array>;
  dispose(): void;
};

/** What the renderer needs from a Worker (a fake in unit tests). */
/** The parts of a Worker the client uses (a real Worker fits; tests pass a fake). */
export type WorkerLike = {
  postMessage(message: RenderRequest): void;
  terminate(): void;
  /** 'message' gets a MessageEvent; 'error' an ErrorEvent (the client's error listener reads it as a plain Event). */
  addEventListener(type: 'message' | 'error', listener: (e: MessageEvent<unknown>) => void): void;
};

type Pending = {
  message: RenderRequest;
  resolve: (b: Uint8Array) => void;
  reject: (e: Error) => void;
  timer?: ReturnType<typeof setTimeout> | undefined;
};

export function createWorkerRenderer(
  options: { createWorker?: () => WorkerLike; timeLimitMs?: number } = {},
): DocumentRenderer {
  const createWorker =
    options.createWorker ?? (() => new Worker(new URL('./renderWorker.ts', import.meta.url), { type: 'module' }));
  const timeLimitMs = options.timeLimitMs ?? RENDER_TIME_LIMIT_MS;
  let worker: WorkerLike | undefined;
  let nextId = 1;
  /** In the order sent: the worker runs them in that order (except cancelled ones). */
  const pending = new Map<number, Pending>();

  const settle = (id: number) => {
    const p = pending.get(id);
    if (!p) return undefined;
    clearTimeout(p.timer);
    pending.delete(id);
    return p;
  };

  const failAll = (message: string) => {
    for (const id of pending.keys()) settle(id)?.reject(new Error(message));
  };

  /** Stops a stuck worker and sends everything still waiting to a fresh one. */
  const restart = () => {
    worker?.terminate();
    worker = undefined;
    const waiting = [...pending.values()];
    for (const p of waiting) {
      clearTimeout(p.timer);
      p.timer = undefined;
    }
    for (const p of waiting) send(p.message);
  };

  const getWorker = (): WorkerLike => {
    if (worker) return worker;
    const w = createWorker();
    w.addEventListener('message', (e: MessageEvent<unknown>) => {
      if (w !== worker) return; // a stopped worker's late reply
      const r: unknown = e.data;
      if (isRenderStarted(r)) {
        const p = pending.get(r.id);
        if (p) {
          clearTimeout(p.timer);
          p.timer = setTimeout(() => {
            if (!pending.has(r.id)) return;
            settle(r.id)?.reject(new RenderTimeoutError(p.message.format, Math.round(timeLimitMs / 1000)));
            restart();
          }, timeLimitMs);
        }
        return;
      }
      if (!isRenderReply(r)) return;
      const p = settle(r.id);
      if (!p) return;
      if (r.ok) p.resolve(r.bytes);
      else p.reject(r.cancelled ? new RenderCancelledError() : new Error(r.message));
    });
    w.addEventListener('error', (e: Event) => {
      if (w !== worker) return;
      failAll((e instanceof ErrorEvent && e.message) || 'The document renderer stopped unexpectedly.');
      w.terminate();
      worker = undefined;
    });
    worker = w;
    return w;
  };

  const send = (message: RenderRequest) => {
    // oxlint-disable-next-line unicorn/require-post-message-target-origin -- dedicated worker, not a window
    getWorker().postMessage(message);
  };

  return {
    render(resume, format, opts = {}) {
      const id = nextId++;
      const message: RenderRequest =
        opts.key === undefined ? { id, format, resume } : { id, format, resume, key: opts.key };
      return new Promise<Uint8Array>((resolve, reject) => {
        pending.set(id, { message, resolve, reject });
        send(message);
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
