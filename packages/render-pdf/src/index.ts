import type { LayoutDocument } from '@applymate/layout-engine';
import { toDocDefinition } from './docDefinition.ts';

export { toDocDefinition } from './docDefinition.ts';
export { PDF_FONT_FILES, ALL_FONT_FILES } from './fonts.ts';

/**
 * Environment-specific pdfmake instance with fonts already registered.
 * Node: see ./node.ts. Browser worker: added in Phase 4.
 */
export type PdfEngine = {
  createPdf(def: object): { getBuffer(): Promise<Uint8Array> };
};

export async function renderPdf(layout: LayoutDocument, engine: PdfEngine): Promise<Uint8Array> {
  const buffer = await engine.createPdf(toDocDefinition(layout)).getBuffer();
  return new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
}
