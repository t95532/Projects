/**
 * Runs the resume importer off the main thread (Phase 8 M3, N4; SECURITY.md section 5): reading a Word file
 * (unzip + XML) and turning lines into a draft resume. PDF text is extracted by pdf.js, in its own worker, before
 * it gets here. Writes nothing; the page decides what to do with the result.
 */
import { importResumeFromLines, linesFromDocx, linesFromPdfItems } from '@applymate/ats-engine';
import { runImport, type ImportRequest, type ImportReply } from './importProtocol.ts';

// A dedicated worker replies to the page that created it; Worker postMessage has no targetOrigin parameter.
const reply = (message: ImportReply) => {
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- worker scope, not a window
  globalThis.postMessage(message);
};

globalThis.addEventListener('message', (e: MessageEvent<ImportRequest>) => {
  void runImport(e.data, { importResumeFromLines, linesFromDocx, linesFromPdfItems }).then(reply);
});
