import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { offlineSupport } from './offlinePlugin.ts';
import { cloudflareHeadersFile, META_CONTENT_SECURITY_POLICY, SECURITY_HEADERS } from './securityHeaders.ts';
import { VISIT_COUNTING_ENV, visitCountingTag, visitCountingToken } from './visitCounting.ts';

/** Cloudflare Web Analytics token for the Cloudflare Pages build only (visitCounting.ts); undefined elsewhere. */
const VISIT_COUNTING_TOKEN = visitCountingToken(process.env);
if (VISIT_COUNTING_TOKEN && process.env['APPLYMATE_CSP_META'] === '1')
  throw new Error(`${VISIT_COUNTING_ENV} is for the Cloudflare Pages build, not the GitHub Pages test site`);

/**
 * For hosting that cannot send headers (the GitHub Pages test site): the security policy goes into the page itself,
 * as the first element of <head>, before any script. Switched on by APPLYMATE_CSP_META=1 in the deploy workflow.
 */
const securityPolicyInPage = (): Plugin => ({
  name: 'applymate-csp-meta',
  apply: 'build',
  transformIndexHtml: {
    order: 'pre',
    handler: () =>
      process.env['APPLYMATE_CSP_META'] === '1'
        ? [
            {
              tag: 'meta',
              attrs: { 'http-equiv': 'Content-Security-Policy', content: META_CONTENT_SECURITY_POLICY },
              injectTo: 'head-prepend',
            },
          ]
        : [],
  },
});

/** Cloudflare Pages reads response headers from a `_headers` file in the build (securityHeaders.ts). */
const hostingHeaders = (): Plugin => {
  let base = '/';
  return {
    name: 'applymate-hosting-headers',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: '_headers',
        source: cloudflareHeadersFile(base, { visitCounting: VISIT_COUNTING_TOKEN !== undefined }),
      });
    },
  };
};

/** Cloudflare Web Analytics script, only when the Cloudflare deploy job sets the token (visitCounting.ts). */
const visitCounting = (): Plugin => ({
  name: 'applymate-visit-counting',
  apply: 'build',
  transformIndexHtml: () => (VISIT_COUNTING_TOKEN ? [visitCountingTag(VISIT_COUNTING_TOKEN)] : []),
});

export default defineConfig({
  // Where the app is served. '/' locally and on Cloudflare Pages; '/Projects/' for the GitHub Pages test site
  // (set by the deploy workflow through APPLYMATE_BASE).
  base: process.env['APPLYMATE_BASE'] ?? '/',
  plugins: [react(), tailwindcss(), securityPolicyInPage(), hostingHeaders(), visitCounting(), offlineSupport()],
  // Lets the Privacy page say visits are counted only on the build that counts them.
  define: { 'import.meta.env.VITE_VISIT_COUNTING': JSON.stringify(VISIT_COUNTING_TOKEN !== undefined) },
  server: {
    port: 5173,
    strictPort: true, // fail loudly instead of silently moving to another port
    host: 'localhost', // not exposed on the local network
    // Build and test output is rewritten by every test run (thousands of files in dist-e2e); watching it kept the
    // dev server and the open app tab busy for hours (Phase 8 M3).
    watch: { ignored: ['**/dist/**', '**/dist-e2e/**', '**/test-results/**', '**/playwright-report/**', '**/*.log'] },
  },
  // The production build is served with the production security headers, so every browser test runs under them.
  preview: { port: 4173, strictPort: true, host: 'localhost', headers: { ...SECURITY_HEADERS } },
  build: {
    // The oldest browsers ApplyMate supports (N9, Phase 9 M4). Tailwind v4's CSS already needs these versions, so the
    // JavaScript is built for the same floor. e2e/oldest-browser.spec.ts removes every newer built-in and runs a journey.
    target: ['chrome111', 'edge111', 'firefox128', 'safari16.4'],
    sourcemap: true,
  },
});
