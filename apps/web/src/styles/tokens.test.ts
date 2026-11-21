// @vitest-environment node
/**
 * Verifies WCAG 2.2 AA contrast for every documented foreground/background token pair,
 * reading the real tokens.css so tests and shipped styles cannot drift.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');
const tokens = Object.fromEntries([...css.matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1]!, m[2]!]));

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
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
  ['success', 'canvas', TEXT],
  ['success', 'success-subtle', TEXT],
  ['warning', 'canvas', TEXT],
  ['warning', 'warning-subtle', TEXT],
  ['danger', 'canvas', TEXT],
  ['danger', 'danger-subtle', TEXT],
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
