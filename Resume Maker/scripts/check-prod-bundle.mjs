/**
 * Verifies the production build (apps/web/dist) does not contain development-only code,
 * and stays within the JS size budget (docs/PRODUCT_REQUIREMENTS.md N1).
 * Run after `pnpm build`.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const ASSETS = 'apps/web/dist/assets';
const FORBIDDEN = ['Simulate a save failure', 'DesignSystemPage', 'Internal page — not included in production'];
const INITIAL_JS_BUDGET_GZIP = 200 * 1024;

const files = readdirSync(ASSETS).filter((f) => f.endsWith('.js'));
if (files.length === 0) throw new Error(`No JS in ${ASSETS} — run pnpm build first`);

let failed = false;
for (const f of files) {
  const src = readFileSync(join(ASSETS, f), 'utf8');
  for (const marker of FORBIDDEN) {
    if (src.includes(marker)) {
      console.error(`✗ ${f} contains development-only code: "${marker}"`);
      failed = true;
    }
  }
}

// Initial JS = the entry script plus every chunk the page preloads (its static imports). Counting only
// the entry under-reports as soon as the bundler splits shared code into separate chunks.
const html = readFileSync('apps/web/dist/index.html', 'utf8');
const entry = [...html.matchAll(/<script[^>]+src="\/assets\/([^"]+\.js)"/g)].map((m) => m[1]);
const preloaded = [...html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="\/assets\/([^"]+\.js)"/g)].map(
  (m) => m[1],
);
const initial = [...new Set([...entry, ...preloaded])];
// Include classic startup scripts outside Vite's assets directory in the same budget.
const startup = [...html.matchAll(/<script[^>]+src="\/([^/"]+\.js)"/g)].map((m) => m[1]);
const startupGzip = startup.reduce((sum, f) => sum + gzipSync(readFileSync(join(ASSETS, '..', f))).length, 0);
if (entry.length === 0) throw new Error('No entry <script> found in dist/index.html');
const initialGzip = startupGzip + initial.reduce((sum, f) => sum + gzipSync(readFileSync(join(ASSETS, f))).length, 0);
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
if (initialGzip > INITIAL_JS_BUDGET_GZIP) {
  console.error(`✗ initial JS ${kb(initialGzip)} gzip exceeds budget ${kb(INITIAL_JS_BUDGET_GZIP)}`);
  failed = true;
}

if (failed) process.exit(1);
console.log(
  `✓ production bundle: no dev-only code in ${files.length} JS files; initial JS ${kb(initialGzip)} gzip (budget ${kb(INITIAL_JS_BUDGET_GZIP)})`,
);
