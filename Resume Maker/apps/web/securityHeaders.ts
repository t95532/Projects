/**
 * The production security policy and headers (SECURITY.md §3), in one place. Used by:
 * - `vite preview`, which serves the production build to every browser test, so the whole suite runs under the
 *   real policy and fails on any violation (e2e/fixtures.ts);
 * - the hosting configuration (Cloudflare Pages `_headers`, Phase 9 milestone 5).
 * The dev server does not use it: hot reload needs inline scripts.
 *
 * While Phase 7 (AI) is on hold the app makes no outside requests, so `connect-src` is just 'self'. The local
 * and HTTPS AI entries of TD-024 are added only when Phase 7 ships.
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  // Plus one fixed <style> that React Aria adds for touch scrolling on pressable elements (usePress,
  // id "react-aria-pressable-style"): allowed by the hash of its exact text, measured in Chromium, WebKit and
  // Firefox (2026-12-07). If a React Aria update changes the text, the policy check in the browser tests fails.
  "style-src 'self' 'sha256-38RhXrc7EdReTKsOm23ZPOCUgniTUUcjky8QOOrQx6o='",
  // Photos are re-encoded on the device and shown from blob: or data: URLs.
  "img-src 'self' data: blob:",
  "font-src 'self'",
  // The render, import and backup workers and pdf.js's worker are files of the app itself.
  "worker-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Trusted Types: script URLs and HTML must be vetted. Only the app's own "default" policy exists, and it
  // approves only the app's own worker files (src/app/trustedTypes.ts). Enforced by Chromium-based browsers.
  "require-trusted-types-for 'script'",
  'trusted-types default',
].join('; ');

/**
 * The same policy for a `<meta http-equiv>` tag, for hosting that cannot send headers (the GitHub Pages test
 * site). Browsers ignore `frame-ancestors` in a meta tag, so it is left out; framing protection needs real
 * headers (Cloudflare, Phase 9 milestone 5).
 */
export const META_CONTENT_SECURITY_POLICY = CONTENT_SECURITY_POLICY.split('; ')
  .filter((directive) => !directive.startsWith('frame-ancestors'))
  .join('; ');

/** Headers sent with every response. */
export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Content-Security-Policy': CONTENT_SECURITY_POLICY,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
};

/** Only over HTTPS (browsers ignore it on plain HTTP): added by the hosting configuration, not by `vite preview`. */
export const HTTPS_ONLY_HEADERS: Readonly<Record<string, string>> = {
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
};

/** Hashed build files (assets/name-HASH.ext) never change under the same name, so browsers may keep them a year. */
export const IMMUTABLE_CACHE = 'public, max-age=31536000, immutable';

/** One `_headers` rule: the path, then one indented "Name: value" line per header. */
const headerRule = (path: string, headers: Readonly<Record<string, string>>) =>
  [path, ...Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`)].join('\n');

/**
 * Cloudflare Pages `_headers` file (Phase 9 milestone 5), written into the build by vite.config.ts so production
 * serves exactly the headers every browser test runs under, plus HTTPS-only ones. Cloudflare merges every rule that
 * matches a path:
 * - every response: the security headers;
 * - hashed files: cached for a year;
 * - the service worker: always rechecked, so a new version is found on the next visit (pages already are: Cloudflare
 *   revalidates HTML by default).
 */
export function cloudflareHeadersFile(base: string): string {
  return `${[
    '# Generated from apps/web/securityHeaders.ts by the build. Do not edit here.',
    headerRule(`${base}*`, { ...SECURITY_HEADERS, ...HTTPS_ONLY_HEADERS }),
    headerRule(`${base}assets/*`, { 'Cache-Control': IMMUTABLE_CACHE }),
    headerRule(`${base}sw.js`, { 'Cache-Control': 'no-cache' }),
  ].join('\n\n')}\n`;
}
