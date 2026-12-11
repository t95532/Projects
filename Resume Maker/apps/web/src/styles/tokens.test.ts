// @vitest-environment node
/**
 * Verifies WCAG 2.2 AA contrast for every documented foreground/background token pair,
 * reading the real tokens.css so tests and shipped styles cannot drift.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');
const tokens = Object.fromEntries(
  [...css.matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1]!, m[2]!]),
);

function channel(hex: string, offset: number): number {
  const c = parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
}

function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const TEXT = 4.5; // WCAG 1.4.3 normal text
const NON_TEXT = 3; // WCAG 1.4.11 UI components & focus indicators

const pairs: [fg: string, bg: string, min: number][] = [
  ['ink', 'canvas', TEXT],
  ['ink', 'surface', TEXT],
  ['ink', 'surface-sunken', TEXT],
  ['ink-muted', 'canvas', TEXT],
  ['ink-muted', 'surface', TEXT],
  ['ink-muted', 'surface-sunken', TEXT],
  ['primary', 'canvas', TEXT],
  ['primary', 'primary-subtle', TEXT],
  ['on-primary', 'primary', TEXT],
  ['on-primary', 'primary-hover', TEXT],
  ['on-primary', 'danger', TEXT], // danger button
  ['canvas', 'ink', TEXT], // tooltip
  ['info', 'info-subtle', TEXT],
  ['ink-muted', 'info-subtle', TEXT],
  ['primary', 'surface', TEXT],
  ['primary', 'surface-sunken', TEXT],
  ['focus', 'surface-sunken', NON_TEXT],
  ['focus', 'primary-subtle', NON_TEXT],
  ['success', 'canvas', TEXT],
  ['success', 'success-subtle', TEXT],
  ['warning', 'canvas', TEXT],
  ['warning', 'warning-subtle', TEXT],
  ['warning', 'surface', TEXT], // inline field warnings inside editor panels
  ['danger', 'canvas', TEXT],
  ['danger', 'danger-subtle', TEXT],
  ['danger', 'surface', TEXT], // inline field errors inside editor panels
  ['line-strong', 'canvas', NON_TEXT],
  ['line-strong', 'surface', NON_TEXT],
  ['focus', 'canvas', NON_TEXT],
  ['focus', 'surface', NON_TEXT],
];

describe('design token contrast (WCAG 2.2 AA)', () => {
  it('parses the token file', () => expect(Object.keys(tokens).length).toBeGreaterThan(15));

  it.each(pairs)('%s on %s ≥ %d:1', (fg, bg, min) => {
    expect(tokens[fg], `missing token --color-${fg}`).toBeDefined();
    expect(tokens[bg], `missing token --color-${bg}`).toBeDefined();
    expect(contrast(tokens[fg]!, tokens[bg]!)).toBeGreaterThanOrEqual(min);
  });
});
