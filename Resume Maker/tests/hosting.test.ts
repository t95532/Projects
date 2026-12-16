/**
 * The Cloudflare Pages `_headers` file (Phase 9 milestone 5) says exactly what securityHeaders.ts says, so the live
 * site sends the headers every browser test runs under. Parsed back the way Cloudflare reads it: a path line, then
 * indented "Name: value" lines; every rule matching a path applies.
 */
import { describe, expect, it } from 'vitest';
import {
  cloudflareHeadersFile,
  HTTPS_ONLY_HEADERS,
  IMMUTABLE_CACHE,
  SECURITY_HEADERS,
} from '../apps/web/securityHeaders.ts';

function parse(file: string): Map<string, Record<string, string>> {
  const rules = new Map<string, Record<string, string>>();
  let current: Record<string, string> | undefined;
  for (const line of file.split('\n')) {
    if (line.trim() === '' || line.startsWith('#')) continue;
    if (line.startsWith('  ')) {
      const at = line.indexOf(':');
      if (!current || at < 0) throw new Error(`Header outside a rule: ${line}`);
      current[line.slice(0, at).trim()] = line.slice(at + 1).trim();
    } else {
      current = {};
      rules.set(line.trim(), current);
    }
  }
  return rules;
}

describe('Cloudflare Pages _headers', () => {
  const rules = parse(cloudflareHeadersFile('/'));

  it('sends every security header, plus HTTPS-only ones, on every response', () => {
    expect(rules.get('/*')).toEqual({ ...SECURITY_HEADERS, ...HTTPS_ONLY_HEADERS });
  });

  it('lets browsers keep hashed files and makes them recheck the service worker', () => {
    expect(rules.get('/assets/*')).toEqual({ 'Cache-Control': IMMUTABLE_CACHE });
    expect(rules.get('/sw.js')).toEqual({ 'Cache-Control': 'no-cache' });
    expect([...rules.keys()]).toEqual(['/*', '/assets/*', '/sw.js']);
  });

  it('keeps every header within Cloudflare’s 2,000-character line limit', () => {
    for (const line of cloudflareHeadersFile('/').split('\n')) expect(line.length).toBeLessThan(2000);
  });

  it('follows the app’s address when it is not served from the root', () => {
    expect([...parse(cloudflareHeadersFile('/Projects/')).keys()]).toEqual([
      '/Projects/*',
      '/Projects/assets/*',
      '/Projects/sw.js',
    ]);
  });
});
