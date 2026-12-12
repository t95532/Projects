/** Messages between the app and the render worker. */
import type { ResumeDocument } from '@applymate/resume-schema';

export type RenderFormat = 'pdf' | 'docx';
export type RenderRequest = {
  id: number;
  format: RenderFormat;
  resume: ResumeDocument;
  /**
   * Requests with the same key supersede each other: when a new one arrives, older ones with that key that
   * have not started yet are cancelled (e.g. "preview" while the user types). Unkeyed requests always run.
   */
  key?: string;
};
export type RenderReply =
  { id: number; ok: true; bytes: Uint8Array } | { id: number; ok: false; message: string; cancelled?: true };

/**
 * Sent by the worker when it starts a request (Phase 9 M4): the app's time limit counts from here, so time spent
 * waiting behind other requests is not counted.
 */
export type RenderStarted = { id: number; started: true };

export function isRenderStarted(v: unknown): v is RenderStarted {
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof Reflect.get(v, 'id') === 'number' &&
    Reflect.get(v, 'started') === true
  );
}

export function isRenderRequest(v: unknown): v is RenderRequest {
  if (typeof v !== 'object' || v === null) return false;
  const format: unknown = Reflect.get(v, 'format');
  const key: unknown = Reflect.get(v, 'key');
  return (
    typeof Reflect.get(v, 'id') === 'number' &&
    (format === 'pdf' || format === 'docx') &&
    typeof Reflect.get(v, 'resume') === 'object' &&
    (key === undefined || typeof key === 'string')
  );
}

export function isRenderReply(v: unknown): v is RenderReply {
  if (typeof v !== 'object' || v === null) return false;
  const ok: unknown = Reflect.get(v, 'ok');
  if (typeof Reflect.get(v, 'id') !== 'number') return false;
  return ok === true ? Reflect.get(v, 'bytes') instanceof Uint8Array : ok === false;
}

/**
 * The worker's queue policy, as a pure function so it can be unit-tested: add `req` to `queue` and return
 * the requests it supersedes (same key, not started). Requests run in arrival order, one at a time.
 */
export function enqueue(queue: RenderRequest[], req: RenderRequest): RenderRequest[] {
  const superseded = req.key === undefined ? [] : queue.filter((q) => q.key === req.key);
  const kept = queue.filter((q) => !superseded.includes(q));
  queue.splice(0, queue.length, ...kept, req);
  return superseded;
}
