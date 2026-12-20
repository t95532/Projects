/**
 * Reads an existing resume file (PDF or DOCX) on this device and turns it into a draft resume (Phase 6 M4).
 * Nothing is uploaded. The draft is only saved after the user reviews it and chooses to create it.
 */
import {
  importResumeFromLines,
  linesFromDocx,
  linesFromPdfItems,
  type ImportResult,
  type PdfTextItemLike,
} from '@applymate/ats-engine';
import { loadPdfJs } from '../ats/extractPdfText.ts';
import { isImportReply, runImport, type ImportReply, type ImportRequest } from './importProtocol.ts';

export const MAX_IMPORT_BYTES = 10 * 1024 * 1024;
const MAX_PAGES = 10;

export class ImportError extends Error {}

async function pdfItems(bytes: Uint8Array): Promise<PdfTextItemLike[][]> {
  const lib = await loadPdfJs();
  const task = lib.getDocument({ data: bytes.slice(), enableXfa: false, verbosity: 0 });
  try {
    const doc = await task.promise.catch(() => {
      throw new ImportError('This PDF could not be opened. It may be damaged or password-protected.');
    });
    const pages: PdfTextItemLike[][] = [];
    for (let n = 1; n <= Math.min(doc.numPages, MAX_PAGES); n++) {
      const content = await (await doc.getPage(n)).getTextContent();
      pages.push(
        content.items.flatMap((it) => {
          if (!('str' in it)) return [];
          const [a = 0, b = 0, , , e = 0, f = 0] = it.transform.map(Number);
          return [{ str: it.str, x: e, y: f, width: it.width, fontSize: Math.hypot(a, b) }];
        }),
      );
    }
    return pages;
  } finally {
    await task.destroy();
  }
}

const startsWith = (bytes: Uint8Array, sig: number[]) => sig.every((b, i) => bytes[i] === b);

/** Detects the format from the file's first bytes, not its name. */
export function fileKind(bytes: Uint8Array): 'pdf' | 'docx' | undefined {
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46])) return 'pdf'; // %PDF
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) return 'docx'; // zip (DOCX is a zip)
  return undefined;
}

export async function readResumeFile(file: File): Promise<ImportResult> {
  const reply = await readDocument(file, false);
  if (!reply.ok) throw new ImportError(reply.message);
  if (!('result' in reply)) throw new ImportError('The resume could not be read.');
  return reply.result;
}

export async function readJobFile(file: File): Promise<string> {
  if (file.size > MAX_IMPORT_BYTES) throw new ImportError('Choose a file up to 10 MB.');
  let text: string;
  if (/\.txt$/i.test(file.name)) {
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
    } catch {
      throw new ImportError('Choose a UTF-8 text file or paste the job description.');
    }
    if (text.includes(String.fromCharCode(0))) throw new ImportError('Choose a plain text file.');
  } else {
    if (!/\.(pdf|docx)$/i.test(file.name)) throw new ImportError('Choose a PDF, DOCX or TXT job description.');
    const reply = await readDocument(file, true);
    if (!reply.ok) throw new ImportError(reply.message);
    if (!('text' in reply)) throw new ImportError('The job description could not be read.');
    text = reply.text;
  }
  if (!text.trim()) throw new ImportError('No readable text found. Paste the description if the file is a scan.');
  return text.trim();
}

async function readDocument(file: File, textOnly: boolean): Promise<ImportReply> {
  if (file.size > MAX_IMPORT_BYTES) {
    throw new ImportError('This file is larger than 10 MB. Resumes are usually well under 1 MB.');
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = fileKind(bytes);
  if (!kind) {
    throw new ImportError(
      /\.doc$/i.test(file.name)
        ? 'Older Word files (.doc) can’t be read. Open it in Word and save it as .docx or PDF, then import that.'
        : 'Only PDF and Word (.docx) files can be imported.',
    );
  }
  const title =
    file.name
      .replace(/\.(pdf|docx)$/i, '')
      .trim()
      .slice(0, 120) || 'Imported resume';
  let request: ImportRequest;
  try {
    // PDF text is extracted by pdf.js (in its own worker); everything else runs in the import worker.
    request = kind === 'pdf' ? { kind, pages: await pdfItems(bytes), title } : { kind, bytes, title };
  } catch (e) {
    if (e instanceof ImportError) throw e;
    throw new ImportError('This file could not be read.', { cause: e });
  }
  return importOffMainThread({ ...request, textOnly });
}

/** Longest a file may take to read before it is abandoned (a damaged or hostile file must not hang the page). */
export const IMPORT_TIMEOUT_MS = 20_000;

function importInWorker(request: ImportRequest): Promise<ImportReply> {
  const worker = new Worker(new URL('./importWorker.ts', import.meta.url), { type: 'module' });
  return new Promise<ImportReply>((resolve, reject) => {
    const timer = setTimeout(() => {
      worker.terminate();
      resolve({ ok: false, message: 'Reading this file took too long, so it was stopped. The file may be damaged.' });
    }, IMPORT_TIMEOUT_MS);
    worker.addEventListener('message', (e: MessageEvent<unknown>) => {
      clearTimeout(timer);
      worker.terminate();
      if (isImportReply(e.data)) resolve(e.data);
      else reject(new Error('Unexpected reply from the import worker.'));
    });
    worker.addEventListener('error', (e) => {
      clearTimeout(timer);
      worker.terminate();
      reject(new Error(e.message || 'The import worker failed.'));
    });
    // Worker.postMessage has no targetOrigin parameter (the lint rule is for window.postMessage).
    // oxlint-disable-next-line unicorn/require-post-message-target-origin -- dedicated worker, not a window
    worker.postMessage(request);
  });
}

/** In a Web Worker where available; on the main thread only if workers are unavailable or fail to start. */
async function importOffMainThread(request: ImportRequest): Promise<ImportReply> {
  if (typeof Worker === 'function') {
    try {
      return await importInWorker(request);
    } catch {
      // e.g. workers blocked by policy: fall through to the main thread.
    }
  }
  return runImport(request, { importResumeFromLines, linesFromDocx, linesFromPdfItems });
}
