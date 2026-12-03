/**
 * Browser / Web Worker adapter for pdfmake (the app's PDF preview and download).
 *
 * - Fonts are supplied by the caller (fetched from same-origin assets) and only the families a layout
 *   uses are loaded, once.
 * - Network and local file access are denied, as in Node: document content can never make the
 *   renderer fetch a URL.
 */
import type { LayoutDocument } from '@applymate/layout-engine';
import { PDF_FONT_FILES } from './fonts.ts';
import type { PdfEngine } from './index.ts';
import { renderPdf } from './index.ts';

type PdfMakeBrowser = PdfEngine & {
  addVirtualFileSystem(vfs: Record<string, { data: string; encoding: 'base64' }>): void;
  addFonts(fonts: object): void;
  setUrlAccessPolicy(cb: (url: string) => boolean): void;
  /** Node build only: the browser build has no local file access to restrict. */
  setLocalAccessPolicy?(cb: (path: string) => boolean): void;
};

/** pdfmake ships no typings: verify the runtime shape instead of asserting it. */
function isPdfMakeBrowser(value: unknown): value is PdfMakeBrowser {
  if (typeof value !== 'object' || value === null) return false;
  return ['createPdf', 'addVirtualFileSystem', 'addFonts', 'setUrlAccessPolicy'].every(
    (k) => typeof Reflect.get(value, k) === 'function',
  );
}

const defaultOf = (v: unknown): unknown =>
  typeof v === 'object' && v !== null ? Reflect.get(v, 'default') : undefined;
const isNamespace = (v: unknown) => Object.prototype.toString.call(v) === '[object Module]';

export type FontLoader = (fileName: string) => Promise<Uint8Array>;
type Family = keyof typeof PDF_FONT_FILES;

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  return btoa(binary);
}

export class BrowserPdfRenderer {
  private engine: Promise<PdfMakeBrowser> | undefined;
  private readonly loaded = new Map<Family, Promise<void>>();

  constructor(private readonly loadFont: FontLoader) {}

  private getEngine(): Promise<PdfMakeBrowser> {
    this.engine ??= import('pdfmake/build/pdfmake.js').then((m: unknown) => {
      // The UMD build is exposed differently depending on the bundler's CommonJS interop: as the module,
      // its default export, a nested default, or the global `pdfMake`. Take the first with the right shape.
      // Prefer the instance itself: a module namespace object re-exports its methods but is read-only.
      const candidates = [defaultOf(defaultOf(m)), defaultOf(m), m, Reflect.get(globalThis, 'pdfMake')];
      const found = candidates.filter((c) => !isNamespace(c)).find(isPdfMakeBrowser);
      if (!found) throw new Error('Unexpected pdfmake module shape — check the pdfmake version (expected 0.3.x).');
      found.setUrlAccessPolicy(() => false);
      found.setLocalAccessPolicy?.(() => false);
      return found;
    });
    return this.engine;
  }

  private ensureFamily(engine: PdfMakeBrowser, family: Family): Promise<void> {
    let p = this.loaded.get(family);
    if (!p) {
      p = (async () => {
        const files = Object.values(PDF_FONT_FILES[family]);
        const entries = await Promise.all(
          files.map(async (f) => [f, { data: toBase64(await this.loadFont(f)), encoding: 'base64' as const }] as const),
        );
        engine.addVirtualFileSystem(Object.fromEntries(entries));
        engine.addFonts({ [family]: PDF_FONT_FILES[family] });
      })();
      this.loaded.set(family, p);
    }
    return p;
  }

  async render(layout: LayoutDocument): Promise<Uint8Array> {
    const engine = await this.getEngine();
    const families = new Set<Family>([layout.fonts.body.pdf, layout.fonts.heading.pdf]);
    await Promise.all([...families].map((f) => this.ensureFamily(engine, f)));
    return renderPdf(layout, engine);
  }
}
