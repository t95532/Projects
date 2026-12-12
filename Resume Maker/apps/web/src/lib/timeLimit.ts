/** Thrown when work takes longer than its time limit (Phase 9 M4). */
export class TimeLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TimeLimitError';
  }
}

/**
 * Settles like `work`, or rejects with TimeLimitError after `ms` (calling `onTimeout` first, to stop the work).
 * The caller moves on either way: work that is stuck can no longer hold up what comes after it.
 */
export function withTimeLimit<T>(work: Promise<T>, ms: number, message: string, onTimeout?: () => void): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      onTimeout?.();
      reject(new TimeLimitError(message));
    }, ms);
  });
  return Promise.race([work, limit]).finally(() => clearTimeout(timer));
}
