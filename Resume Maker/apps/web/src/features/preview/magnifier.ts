/**
 * Geometry for the hover magnifier (desktop and laptop, mouse only): a lens follows the pointer over a page and a
 * panel in the middle of the screen shows the part under the lens, enlarged.
 */

/** How much larger the panel shows the page than it appears in the preview. */
export const MAGNIFY = 2.5;

export type Box = { left: number; top: number; width: number; height: number };

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/** Size of the magnifier panel for a screen of this size (CSS px). */
export function panelSize(screenWidth: number, screenHeight: number): { width: number; height: number } {
  return {
    width: Math.round(Math.min(720, screenWidth * 0.6)),
    height: Math.round(Math.min(560, screenHeight * 0.7)),
  };
}

/** The lens: the part of the page the panel shows, centred on the pointer and kept inside the page. */
export function lensFor(
  page: Box,
  x: number,
  y: number,
  panel: { width: number; height: number },
  power = MAGNIFY,
): Box {
  const width = Math.min(panel.width / power, page.width);
  const height = Math.min(panel.height / power, page.height);
  return {
    left: clamp(x - width / 2, page.left, page.left + page.width - width),
    top: clamp(y - height / 2, page.top, page.top + page.height - height),
    width,
    height,
  };
}

/** The lens in the pixels of a picture of the whole page (`sourceWidth` × `sourceHeight`). */
export function sourceRect(page: Box, lens: Box, sourceWidth: number, sourceHeight: number): Box {
  const sx = sourceWidth / page.width;
  const sy = sourceHeight / page.height;
  return {
    left: (lens.left - page.left) * sx,
    top: (lens.top - page.top) * sy,
    width: lens.width * sx,
    height: lens.height * sy,
  };
}
