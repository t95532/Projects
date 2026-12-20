/**
 * Messages between the page and the import worker, and the import step itself (shared by the worker and the
 * main-thread fallback, so both behave the same).
 */
import { APP_NAME } from '@applymate/resume-schema/brand';
import type {
  ImportResult,
  importResumeFromLines,
  linesFromDocx,
  linesFromPdfItems,
  PdfTextItemLike,
} from '@applymate/ats-engine';
import { ImportFileError } from '@applymate/ats-engine';

export type ImportRequest = { textOnly?: boolean } & (
  { kind: 'docx'; bytes: Uint8Array; title: string } | { kind: 'pdf'; pages: PdfTextItemLike[][]; title: string }
);

export type ImportReply =
  { ok: true; text: string } | { ok: true; result: ImportResult } | { ok: false; message: string };

export const NO_TEXT_MESSAGE = `No text was found in this file. It may be a scanned image of a resume, which ${APP_NAME} can’t read.`;

type Engine = {
  importResumeFromLines: typeof importResumeFromLines;
  linesFromDocx: typeof linesFromDocx;
  linesFromPdfItems: typeof linesFromPdfItems;
};

export async function runImport(req: ImportRequest, engine: Engine): Promise<ImportReply> {
  try {
    const lines = req.kind === 'pdf' ? engine.linesFromPdfItems(req.pages) : await engine.linesFromDocx(req.bytes);
    if (req.textOnly) return { ok: true, text: lines.map((line) => line.parts.join(' ')).join('\n') };
    if (lines.length === 0) return { ok: false, message: NO_TEXT_MESSAGE };
    return { ok: true, result: engine.importResumeFromLines(lines, { title: req.title }) };
  } catch (e) {
    return {
      ok: false,
      message: e instanceof ImportFileError ? e.message : 'This file could not be read.',
    };
  }
}

export const isImportReply = (v: unknown): v is ImportReply =>
  typeof v === 'object' && v !== null && typeof Reflect.get(v, 'ok') === 'boolean';
