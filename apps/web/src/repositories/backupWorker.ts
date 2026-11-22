/** Parses and validates a backup file off the main thread (DATABASE_SCHEMA.md §9 step 2). Writes nothing. */
import { parseBackupText, type ParseResult } from './backup.ts';

// A dedicated worker replies to the page that created it; Worker postMessage has no targetOrigin
// parameter (the lint rule is for window.postMessage).
const reply = (result: ParseResult) => {
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- worker scope, not a window
  globalThis.postMessage(result);
};

globalThis.addEventListener('message', (e: MessageEvent<unknown>) => {
  const file = e.data;
  if (!(file instanceof Blob)) return;
  void file.text().then(
    (text) => reply(parseBackupText(text)),
    () => reply({ ok: false, message: 'The file could not be read.' }),
  );
});
