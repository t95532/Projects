// @vitest-environment node
import { createResume } from '@applymate/resume-schema';
import { describe, expect, it } from 'vitest';
import { enqueue, isRenderReply, isRenderRequest, type RenderRequest } from './renderProtocol.ts';

const resume = createResume({ title: 'Queue test' });
const req = (id: number, key?: string): RenderRequest => ({ id, format: 'pdf', resume, ...(key ? { key } : {}) });

describe('render queue (cancellable rendering)', () => {
  it('a newer keyed request supersedes queued requests with the same key, and only those', () => {
    const queue: RenderRequest[] = [];
    expect(enqueue(queue, req(1, 'preview'))).toEqual([]);
    expect(enqueue(queue, req(2))).toEqual([]); // e.g. a download: never cancelled
    expect(enqueue(queue, req(3, 'thumb'))).toEqual([]);
    expect(enqueue(queue, req(4, 'preview')).map((r) => r.id)).toEqual([1]);
    expect(queue.map((r) => r.id)).toEqual([2, 3, 4]); // arrival order kept
  });

  it('typing fast leaves only the newest preview waiting', () => {
    const queue: RenderRequest[] = [];
    const cancelled: number[] = [];
    for (let id = 1; id <= 20; id++) cancelled.push(...enqueue(queue, req(id, 'preview')).map((r) => r.id));
    expect(queue.map((r) => r.id)).toEqual([20]);
    expect(cancelled).toHaveLength(19);
  });

  it('validates messages in both directions', () => {
    expect(isRenderRequest(req(1, 'preview'))).toBe(true);
    expect(isRenderRequest({ ...req(1), key: 42 })).toBe(false);
    expect(isRenderRequest({ id: 1, format: 'exe', resume })).toBe(false);
    expect(isRenderReply({ id: 1, ok: true, bytes: new Uint8Array([1]) })).toBe(true);
    expect(isRenderReply({ id: 1, ok: false, message: 'x', cancelled: true })).toBe(true);
    expect(isRenderReply({ id: 1, ok: true })).toBe(false);
  });
});
