/**
 * Node adapter for pdfmake (used by tests and tooling).
 * Fonts are loaded into pdfmake's virtual file system; network and local file access are denied,
 * so document content can never make the renderer fetch URLs or read arbitrary files.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_FONT_FILES, PDF_FONT_FILES } from './fonts.ts';
import type { PdfEngine } from './index.ts';

type PdfMakeNode = PdfEngine & {
  sharedVirtualfs: { writeFileSync(name: string, content: Uint8Array): void };
  addFonts(fonts: object): void;
  setUrlAccessPolicy(cb: (url: string) => boolean): void;
  setLocalAccessPolicy(cb: (path: string) => boolean): void;
};

const FONT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'fonts');

let engine: PdfMakeNode | undefined;

export function createNodePdfEngine(): PdfEngine {
  if (engine) return engine;
  const require = createRequire(import.meta.url);
  const pdfmake = require('pdfmake') as PdfMakeNode;
  for (const file of ALL_FONT_FILES) pdfmake.sharedVirtualfs.writeFileSync(file, readFileSync(join(FONT_DIR, file)));
  pdfmake.addFonts(PDF_FONT_FILES);
  pdfmake.setUrlAccessPolicy(() => false);
  pdfmake.setLocalAccessPolicy(() => false);
  engine = pdfmake;
  return engine;
}
