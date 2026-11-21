/**
 * Renders PDF pages to PNG for visual inspection and (Phase 5) golden-image regression.
 * Usage: node scripts/pdf-to-png.mjs <file.pdf|dir> [scale=1.5]
 * Output: <name>.p<N>.png next to each PDF.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createCanvas } from '@napi-rs/canvas';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const [target = 'tests/documents/__output__', scaleArg = '1.5'] = process.argv.slice(2);
const scale = Number(scaleArg);
const files = statSync(target).isDirectory()
  ? readdirSync(target)
      .filter((f) => f.endsWith('.pdf'))
      .map((f) => join(target, f))
  : [target];

for (const file of files) {
  const task = getDocument({ data: new Uint8Array(readFileSync(file)), enableXfa: false, verbosity: 0 });
  const doc = await task.promise;
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const vp = page.getViewport({ scale });
    const canvas = createCanvas(Math.ceil(vp.width), Math.ceil(vp.height));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
    const out = file.replace(/\.pdf$/, `.p${p}.png`);
    writeFileSync(out, canvas.toBuffer('image/png'));
    console.log(out);
  }
  await task.destroy();
}
