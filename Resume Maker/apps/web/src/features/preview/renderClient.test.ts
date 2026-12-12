// @vitest-environment node
/** The render client's time limit and recovery (Phase 9 M4), with a fake worker and fake timers. */
import { createResume } from '@applymate/resume-schema';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createWorkerRenderer, RenderTimeoutError, type WorkerLike } from './renderClient.ts';
import type { RenderRequest } from './renderProtocol.ts';

class FakeWorker implements WorkerLike {
  readonly sent: RenderRequest[] = [];
  terminated = false;
  private listeners: ((e: MessageEvent<unknown>) => void)[] = [];
  postMessage(m: RenderRequest) {
    this.sent.push(m);
  }
  terminate() {
    this.terminated = true;
  }
  addEventListener(type: 'message' | 'error', l: (e: MessageEvent<unknown>) => void) {
    if (type === 'message') this.listeners.push(l);
  }
  /** Simulates a message from the worker. */
  emit(data: unknown) {
    for (const l of this.listeners) l(new MessageEvent('message', { data }));
  }
}

const resume = createResume({ title: 'Time limit test' });
const LIMIT = 1000;

let workers: FakeWorker[];
const renderer = () =>
  createWorkerRenderer({
    timeLimitMs: LIMIT,
    createWorker: () => {
      const w = new FakeWorker();
      workers.push(w);
      return w;
    },
  });

beforeEach(() => {
  workers = [];
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

describe('render time limit (one stuck request must not block the rest)', () => {
  it('stops a request that runs too long with a clear error, and runs the waiting ones in a fresh worker', async () => {
    const r = renderer();
    const stuck = r.render(resume, 'pdf', { key: 'preview' });
    const next = r.render(resume, 'docx');
    const [first] = workers;
    first!.emit({ id: 1, started: true }); // request 1 starts and never finishes

    const stuckError = stuck.catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(LIMIT);
    expect(await stuckError).toBeInstanceOf(RenderTimeoutError);
    await expect(stuck).rejects.toThrow(/took longer than 1 seconds, so it was stopped/);
    expect(first!.terminated).toBe(true);

    // The waiting request went to a new worker, which completes it.
    expect(workers).toHaveLength(2);
    const second = workers[1]!;
    expect(second.sent.map((m) => m.id)).toEqual([2]);
    second.emit({ id: 2, started: true });
    second.emit({ id: 2, ok: true, bytes: new Uint8Array([7]) });
    await expect(next).resolves.toEqual(new Uint8Array([7]));
  });

  it('does not count time spent waiting behind other requests', async () => {
    const r = renderer();
    const slowDownload = r.render(resume, 'pdf');
    const preview = r.render(resume, 'pdf', { key: 'preview' });
    const w = workers[0]!;
    w.emit({ id: 1, started: true });
    await vi.advanceTimersByTimeAsync(LIMIT - 100);
    w.emit({ id: 1, ok: true, bytes: new Uint8Array([1]) });
    await expect(slowDownload).resolves.toEqual(new Uint8Array([1]));
    // Request 2 has now waited almost the whole limit, but its own time starts only now.
    w.emit({ id: 2, started: true });
    await vi.advanceTimersByTimeAsync(LIMIT - 100);
    w.emit({ id: 2, ok: true, bytes: new Uint8Array([2]) });
    await expect(preview).resolves.toEqual(new Uint8Array([2]));
    expect(w.terminated).toBe(false);
  });

  it('ignores a late reply from a worker that was stopped', async () => {
    const r = renderer();
    const stuck = r.render(resume, 'pdf');
    const first = workers[0]!;
    first.emit({ id: 1, started: true });
    const stuckError = stuck.catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(LIMIT);
    expect(await stuckError).toBeInstanceOf(RenderTimeoutError);
    first.emit({ id: 1, ok: true, bytes: new Uint8Array([9]) }); // too late: must change nothing
    const again = r.render(resume, 'pdf');
    const second = workers[1]!;
    second.emit({ id: 2, started: true });
    second.emit({ id: 2, ok: true, bytes: new Uint8Array([3]) });
    await expect(again).resolves.toEqual(new Uint8Array([3]));
  });
});
