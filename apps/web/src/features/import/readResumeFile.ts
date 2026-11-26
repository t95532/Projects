/**
 * Reads an existing resume file (PDF or DOCX) on this device and turns it into a draft resume (Phase 6 M4).
 * Nothing is uploaded. The draft is only saved after the user reviews it and chooses to create it.
 */
import {
  ImportFileError,
  importResumeFromLines,
  linesFromDocx,
  linesFromPdfItems,
  type ImportResult,
  type PdfTextItemLike,
} from '@applymate/ats-engine';
import { loadPdfJs } from '../ats/extractPdfText.ts';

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
  let lines;
  try {
    lines = kind === 'pdf' ? linesFromPdfItems(await pdfItems(bytes)) : await linesFromDocx(bytes);
  } catch (e) {
    if (e instanceof ImportError) throw e;
    if (e instanceof ImportFileError) throw new ImportError(e.message, { cause: e });
    throw new ImportError('This file could not be read.', { cause: e });
  }
  if (lines.length === 0) {
    throw new ImportError(
      'No text was found in this file. It may be a scanned image of a resume, which ApplyMate can’t read.',
    );
  }
  const title =
    file.name
      .replace(/\.(pdf|docx)$/i, '')
      .trim()
      .slice(0, 120) || 'Imported resume';
  return importResumeFromLines(lines, { title });
}
