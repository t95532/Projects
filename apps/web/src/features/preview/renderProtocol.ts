/** Messages between the app and the render worker. */
import type { ResumeDocument } from '@applymate/resume-schema';

export type RenderFormat = 'pdf' | 'docx';
export type RenderRequest = { id: number; format: RenderFormat; resume: ResumeDocument };
export type RenderReply = { id: number; ok: true; bytes: Uint8Array } | { id: number; ok: false; message: string };

export function isRenderRequest(v: unknown): v is RenderRequest {
  if (typeof v !== 'object' || v === null) return false;
  const format: unknown = Reflect.get(v, 'format');
  return (
    typeof Reflect.get(v, 'id') === 'number' &&
    (format === 'pdf' || format === 'docx') &&
    typeof Reflect.get(v, 'resume') === 'object'
  );
}

export function isRenderReply(v: unknown): v is RenderReply {
  if (typeof v !== 'object' || v === null) return false;
  const ok: unknown = Reflect.get(v, 'ok');
  if (typeof Reflect.get(v, 'id') !== 'number') return false;
  return ok === true ? Reflect.get(v, 'bytes') instanceof Uint8Array : ok === false;
}
