// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TimeLimitError, withTimeLimit } from './timeLimit.ts';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('withTimeLimit', () => {
  it('passes the result through when the work finishes in time', async () => {
    await expect(withTimeLimit(Promise.resolve(5), 100, 'slow')).resolves.toBe(5);
    await expect(withTimeLimit(Promise.reject(new Error('boom')), 100, 'slow')).rejects.toThrow('boom');
  });

  it('rejects with the message and calls onTimeout when the work never finishes', async () => {
    const onTimeout = vi.fn<() => void>();
    const p = withTimeLimit(new Promise(() => {}), 100, 'Took too long.', onTimeout);
    const error = p.catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(100);
    expect(await error).toEqual(new TimeLimitError('Took too long.'));
    expect(onTimeout).toHaveBeenCalledOnce();
  });
});
