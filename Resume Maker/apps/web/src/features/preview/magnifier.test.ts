import { describe, expect, it } from 'vitest';
import { lensFor, MAGNIFY, panelSize, sourceRect } from './magnifier.ts';

const page = { left: 100, top: 50, width: 400, height: 566 };

describe('hover magnifier geometry', () => {
  it('sizes the panel to the screen, up to 720 × 560', () => {
    expect(panelSize(1920, 1080)).toEqual({ width: 720, height: 560 });
    expect(panelSize(1024, 640)).toEqual({ width: 614, height: 448 });
  });

  it('centres the lens on the pointer and keeps it inside the page', () => {
    const panel = { width: 500, height: 400 };
    expect(lensFor(page, 300, 300, panel)).toEqual({
      left: 300 - 100,
      top: 300 - 80,
      width: 500 / MAGNIFY,
      height: 400 / MAGNIFY,
    });
    // Top-left corner: pushed back inside.
    expect(lensFor(page, 101, 51, panel)).toMatchObject({ left: 100, top: 50 });
    // Bottom-right corner.
    expect(lensFor(page, 499, 615, panel)).toMatchObject({ left: 300, top: 456 });
    // A lens larger than the page is the page.
    expect(lensFor(page, 300, 300, { width: 2000, height: 2000 })).toEqual(page);
  });

  it('maps the lens to the pixels of a sharper picture of the page', () => {
    const lens = { left: 200, top: 150, width: 200, height: 160 };
    expect(sourceRect(page, lens, 1600, 2264)).toEqual({ left: 400, top: 400, width: 800, height: 640 });
  });
});
