/** The list behind the "PDF can't show these characters" check must match the fonts that draw the PDF. */
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, it } from 'vitest';
import { pdfCanShow, serifLacks } from '@applymate/resume-schema';

type Fontkit = { openSync(path: string): { characterSet: number[] } };

const root = join(import.meta.dirname, '../..');

/** pdfmake's own font reader (pdfmake → pdfkit → fontkit), so the test sees the characters the renderer sees. */
async function fontkit(): Promise<Fontkit> {
  const fromRenderer = createRequire(join(root, 'packages/render-pdf/package.json'));
  const fromPdfmake = createRequire(fromRenderer.resolve('pdfmake'));
  const fromPdfkit = createRequire(fromPdfmake.resolve('pdfkit'));
  const module: Fontkit = await import(pathToFileURL(fromPdfkit.resolve('fontkit')).href);
  return module;
}

it('matches the characters in the font files', async () => {
  const reader = await fontkit();
  const load = (family: string, styles: string[]) =>
    styles.map(
      (style) => new Set(reader.openSync(join(root, `packages/render-pdf/fonts/${family}-${style}.ttf`)).characterSet),
    );
  const main = load('Carlito', ['Regular', 'Bold', 'Italic', 'BoldItalic']);
  const serif = load('Caladea', ['Regular', 'Bold']); // names and headings are never italic
  const wrong: string[] = [];
  for (let code = 0x20; code <= 0x1ffff; code++) {
    if (code >= 0xd800 && code <= 0xdfff) continue; // surrogates are not characters
    const char = String.fromCodePoint(code);
    if (/\s/.test(char)) continue;
    const inMain = main.every((f) => f.has(code));
    const inSerif = serif.every((f) => f.has(code));
    if (pdfCanShow(char) !== inMain || serifLacks(char) !== (inMain && !inSerif)) wrong.push(code.toString(16));
  }
  expect(wrong).toEqual([]);
});
