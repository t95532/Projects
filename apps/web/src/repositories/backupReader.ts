import { MAX_BACKUP_BYTES, parseBackupText, type ParseResult } from './backup.ts';

const isParseResult = (v: unknown): v is ParseResult =>
  typeof v === 'object' && v !== null && typeof Reflect.get(v, 'ok') === 'boolean';

function parseInWorker(file: File): Promise<ParseResult> {
  const worker = new Worker(new URL('./backupWorker.ts', import.meta.url), { type: 'module' });
  return new Promise<ParseResult>((resolve, reject) => {
    worker.addEventListener('message', (e: MessageEvent<unknown>) => {
      worker.terminate();
      if (isParseResult(e.data)) resolve(e.data);
      else reject(new Error('Unexpected reply from the backup reader.'));
    });
    worker.addEventListener('error', (e) => {
      worker.terminate();
      reject(new Error(e.message || 'The backup reader failed.'));
    });
    // Worker.postMessage has no targetOrigin parameter (the lint rule is for window.postMessage).
    // oxlint-disable-next-line unicorn/require-post-message-target-origin -- dedicated worker, not a window
    worker.postMessage(file);
  });
}

/**
 * Reads a backup file chosen by the user: size check, then parse + validate in a Web Worker so a large
 * file does not freeze the page. Falls back to the main thread where workers are unavailable.
 * Nothing is written to storage.
 */
export async function readBackupFile(file: File): Promise<ParseResult> {
  if (file.size > MAX_BACKUP_BYTES) {
    return { ok: false, message: 'This file is larger than 50 MB, the limit for a backup.' };
  }
  if (typeof Worker === 'function') {
    try {
      return await parseInWorker(file);
    } catch {
      // e.g. workers blocked by policy: parse on the main thread instead.
    }
  }
  return parseBackupText(await file.text());
}
