/**
 * The Cloudflare Pages `_headers` file (Phase 9 milestone 5) says exactly what securityHeaders.ts says, so the live
 * site sends the headers every browser test runs under. Parsed back the way Cloudflare reads it: a path line, then
 * indented "Name: value" lines; every rule matching a path applies.
 */
import { describe, expect, it } from 'vitest';
import {
  cloudflareHeadersFile,
  CONTENT_SECURITY_POLICY,
  HTTPS_ONLY_HEADERS,
  IMMUTABLE_CACHE,
  SECURITY_HEADERS,
} from '../apps/web/securityHeaders.ts';
import { VISIT_COUNTING_SCRIPT, visitCountingTag, visitCountingToken } from '../apps/web/visitCounting.ts';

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

const policyOf = (file: string) => parse(file).get('/*')?.['Content-Security-Policy'] ?? '';

describe('visit counting (Cloudflare Web Analytics, Cloudflare Pages build only)', () => {
  const TOKEN = '0123456789abcdef0123456789abcdef';

  it('is off unless the token is set, and the default policy allows no outside address', () => {
    expect(visitCountingToken({})).toBeUndefined();
    expect(visitCountingToken({ APPLYMATE_CF_ANALYTICS_TOKEN: '  ' })).toBeUndefined();
    expect(policyOf(cloudflareHeadersFile('/'))).toBe(CONTENT_SECURITY_POLICY);
    expect(CONTENT_SECURITY_POLICY).not.toContain('https:');
  });

  it('allows exactly Cloudflare’s script and report address when on, and changes nothing else', () => {
    const counting = policyOf(cloudflareHeadersFile('/', { visitCounting: true }));
    const changed = counting.split('; ').filter((d) => !CONTENT_SECURITY_POLICY.split('; ').includes(d));
    expect(changed).toEqual([
      "script-src 'self' https://static.cloudflareinsights.com",
      "connect-src 'self' https://cloudflareinsights.com",
    ]);
    const rules = parse(cloudflareHeadersFile('/', { visitCounting: true }));
    expect({ ...rules.get('/*'), 'Content-Security-Policy': CONTENT_SECURITY_POLICY }).toEqual({
      ...SECURITY_HEADERS,
      ...HTTPS_ONLY_HEADERS,
    });
  });

  it('accepts a token and writes Cloudflare’s documented script tag', () => {
    expect(visitCountingToken({ APPLYMATE_CF_ANALYTICS_TOKEN: ` ${TOKEN}\n` })).toBe(TOKEN);
    expect(visitCountingTag(TOKEN)).toEqual({
      tag: 'script',
      attrs: { defer: true, src: VISIT_COUNTING_SCRIPT, 'data-cf-beacon': `{"token":"${TOKEN}","spa":true}` },
      injectTo: 'body',
    });
    expect(VISIT_COUNTING_SCRIPT).toBe('https://static.cloudflareinsights.com/beacon.min.js');
  });

  it('refuses a token that could change the page', () => {
    for (const bad of ['short', `${TOKEN}"><script>`, `${TOKEN} x`, 'a'.repeat(129)])
      expect(() => visitCountingToken({ APPLYMATE_CF_ANALYTICS_TOKEN: bad })).toThrow(/does not look like/);
  });
});
