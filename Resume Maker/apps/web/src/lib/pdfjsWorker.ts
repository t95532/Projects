/**
 * pdf.js's worker, with the polyfills loaded first (N9, Phase 9 M4): pdf.js 6 calls Promise.withResolvers inside its
 * worker too, which Safari before 17.4 and Chrome before 119 lack. Built as its own self-contained worker file and
 * given to pdf.js as its workerSrc (PdfPages.tsx, extractPdfText.ts); pdf.js still starts and stops it per document.
 */
// A worker entry: both imports are for their effects, in this order (polyfills first).
// oxlint-disable-next-line import/no-unassigned-import -- installs the polyfills
import './polyfills.ts';
// oxlint-disable-next-line import/no-unassigned-import -- pdf.js's worker starts itself on import
import 'pdfjs-dist/legacy/build/pdf.worker.min.mjs';

// PDF.js 6 also uses transferToFixedLength when packing font data. Without
// it the worker may return a page count but omit the drawing commands.
// Only this worker needs the fallback. All supported browsers have structuredClone.
if (typeof Reflect.get(ArrayBuffer.prototype, 'transferToFixedLength') !== 'function') {
  // oxlint-disable-next-line no-extend-native -- PDF.js calls this method directly on its own buffers in this worker.
  Object.defineProperty(ArrayBuffer.prototype, 'transferToFixedLength', {
    configurable: true,
    writable: true,
    value(this: ArrayBuffer, length: number = this.byteLength): ArrayBuffer {
      const copy = new ArrayBuffer(length);
      new Uint8Array(copy).set(new Uint8Array(this, 0, Math.min(this.byteLength, copy.byteLength)));
      structuredClone(null, { transfer: [this] });
      return copy;
    },
  });
}
