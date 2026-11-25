/**
 * Rasterises page 1 of a PDF with pdf.js onto a Node canvas (same approach as scripts/pdf-to-png.mjs).
 * Plain JavaScript: pdf.js's types expect browser canvases, @napi-rs/canvas provides compatible ones.
 */
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

/** @param {Uint8Array} pdf */
export async function rasterizeFirstPage(pdf) {
  const task = getDocument({ data: pdf.slice(), enableXfa: false, verbosity: 0 });
  try {
    const page = await (await task.promise).getPage(1);
    const viewport = page.getViewport({ scale: 1 });
    const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    return {
      width: canvas.width,
      height: canvas.height,
      png: canvas.toBuffer('image/png'),
      rgba: ctx.getImageData(0, 0, canvas.width, canvas.height).data,
    };
  } finally {
    await task.destroy();
  }
}

/** @param {Uint8Array} png */
export async function decodePng(png) {
  const img = await loadImage(png);
  const canvas = createCanvas(img.width, img.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  return { width: img.width, height: img.height, rgba: ctx.getImageData(0, 0, img.width, img.height).data };
}

/**
 * @param {number} width
 * @param {number} height
 * @param {Uint8ClampedArray} rgba
 */
export function encodePng(width, height, rgba) {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const data = ctx.createImageData(width, height);
  data.data.set(rgba);
  ctx.putImageData(data, 0, 0);
  return canvas.toBuffer('image/png');
}
