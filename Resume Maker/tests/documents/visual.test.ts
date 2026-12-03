/**
 * Phase 5: golden-image visual regression for the PDF. Page 1 of every template (short fixture, default
 * settings) is rasterised with pdf.js and compared pixel by pixel with an approved reference image in
 * tests/documents/golden/. An unintended visual change fails the build and writes a diff image.
 *
 * Updating references after an INTENDED change: `pnpm test:golden`, then review the new images in the commit
 * diff before committing them.
 *
 * Tolerance: anti-aliasing differs slightly between machines and operating systems, so a pixel counts as
 * changed only if a channel differs by more than 48 (of 255), and up to 0.5% of pixels may change.
 * Visual regression for DOCX needs LibreOffice and runs in CI only (not yet set up; DOCUMENT_GENERATION.md §6).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { allFixtures } from '@applymate/resume-schema/fixtures';
import { buildLayout, TEMPLATES } from '@applymate/layout-engine';
import { renderPdf } from '@applymate/render-pdf';
import { createNodePdfEngine } from '@applymate/render-pdf/node';
import { decodePng, encodePng, rasterizeFirstPage } from './rasterize.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const GOLDEN = join(HERE, 'golden');
const DIFFS = join(HERE, '__output__', 'visual');
mkdirSync(GOLDEN, { recursive: true });
mkdirSync(DIFFS, { recursive: true });
const UPDATE = process.env['UPDATE_GOLDEN'] === '1';
const CHANNEL_TOLERANCE = 48;
const MAX_CHANGED_SHARE = 0.005;
const engine = createNodePdfEngine();

describe('PDF visual regression (page 1, every template)', () => {
  it.each(Object.keys(TEMPLATES))('%s', async (templateId) => {
    const layout = buildLayout(structuredClone(allFixtures.shortFresher), templateId);
    const actual = await rasterizeFirstPage(await renderPdf(layout, engine));
    const goldenPath = join(GOLDEN, `${templateId}.png`);

    if (UPDATE || !existsSync(goldenPath)) {
      writeFileSync(goldenPath, actual.png);
      if (!UPDATE)
        throw new Error(`No reference image for ${templateId}: created ${goldenPath}; review and commit it.`);
      return;
    }

    const golden = await decodePng(readFileSync(goldenPath));
    expect([golden.width, golden.height]).toEqual([actual.width, actual.height]);
    const a = golden.rgba;
    const b = actual.rgba;
    const diff = new Uint8ClampedArray(a.length);
    let changed = 0;
    for (let i = 0; i < a.length; i += 4) {
      const delta = Math.max(Math.abs(a[i]! - b[i]!), Math.abs(a[i + 1]! - b[i + 1]!), Math.abs(a[i + 2]! - b[i + 2]!));
      const isChanged = delta > CHANNEL_TOLERANCE;
      if (isChanged) changed++;
      // Changed pixels red; everything else a faded copy of the reference.
      diff[i] = isChanged ? 255 : a[i]! * 0.3 + 178;
      diff[i + 1] = isChanged ? 0 : a[i + 1]! * 0.3 + 178;
      diff[i + 2] = isChanged ? 0 : a[i + 2]! * 0.3 + 178;
      diff[i + 3] = 255;
    }
    const share = changed / (a.length / 4);
    if (share > MAX_CHANGED_SHARE) {
      writeFileSync(join(DIFFS, `${templateId}.diff.png`), encodePng(actual.width, actual.height, diff));
      writeFileSync(join(DIFFS, `${templateId}.actual.png`), actual.png);
    }
    expect(
      Math.round(share * 10_000) / 100,
      `${templateId}: ${changed} pixels changed; see tests/documents/__output__/visual/`,
    ).toBeLessThanOrEqual(MAX_CHANGED_SHARE * 100);
  });
});
