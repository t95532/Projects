/**
 * Release build check for Cloudflare Pages (Phase 9 milestone 5, docs/DEPLOYMENT.md). Run after `pnpm build`.
 * Verifies the build in apps/web/dist is what production must serve:
 * - `_headers` is exactly the one generated from apps/web/securityHeaders.ts (the headers every browser test uses);
 * - no top-level 404.html, so Cloudflare Pages treats the app as a single-page app and opens /resumes and other app
 *   addresses directly;
 * - the page carries no in-page security policy (production sends real headers; the meta tag is only for the
 *   GitHub Pages test site);
 * - every file is within Cloudflare Pages limits (25 MiB a file, 20,000 files);
 * - the offline service worker exists and lists every file it must store, and nothing it must not;
 * - visit counting (apps/web/visitCounting.ts) is in the page, and allowed by the policy, exactly when the build's
 *   environment sets its token: run this check with the same environment as the build.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { cloudflareHeadersFile } from '../apps/web/securityHeaders.ts';
import { filesToStore } from '../apps/web/src/offline/offlineRules.ts';
import { VISIT_COUNTING_SCRIPT, visitCountingToken } from '../apps/web/visitCounting.ts';

const DIST = 'apps/web/dist';
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_FILES = 20_000;

const files = readdirSync(DIST, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => relative(DIST, join(entry.parentPath, entry.name)).replaceAll('\\', '/'));
if (!files.includes('index.html')) throw new Error(`No ${DIST}/index.html: run pnpm build first`);

const problems = [];
const read = (file) => readFileSync(join(DIST, file), 'utf8');

const counting = visitCountingToken(process.env);
if (!files.includes('_headers')) problems.push('_headers is missing');
else if (read('_headers') !== cloudflareHeadersFile('/', { visitCounting: counting !== undefined }))
  problems.push(
    '_headers differs from cloudflareHeadersFile("/"): was the build made with another base address, or another ' +
      'visit-counting setting?',
  );
const page = read('index.html');
if (counting && !page.includes(`src="${VISIT_COUNTING_SCRIPT}"`))
  problems.push('visit counting is on but not in index.html');
if (counting && !page.includes(counting)) problems.push('index.html has another visit-counting token');
if (!counting && page.includes('cloudflareinsights')) problems.push('index.html counts visits, but no token is set');

if (files.includes('404.html')) problems.push('404.html would turn off single-page routing on Cloudflare Pages');
if (/http-equiv="Content-Security-Policy"/i.test(read('index.html')))
  problems.push('index.html has an in-page security policy (APPLYMATE_CSP_META is for the GitHub Pages test site)');

if (files.length > MAX_FILES) problems.push(`${files.length} files (limit ${MAX_FILES})`);
for (const file of files) {
  const size = statSync(join(DIST, file)).size;
  if (size > MAX_FILE_BYTES) problems.push(`${file} is ${(size / 1048576).toFixed(1)} MiB (limit 25 MiB)`);
}

if (!files.includes('sw.js')) problems.push('sw.js (offline use) is missing');
else {
  const worker = read('sw.js');
  const stored = filesToStore(files);
  for (const file of stored) if (!worker.includes(file)) problems.push(`sw.js does not store ${file}`);
  // index.html is stored under the app address (offlineRules.ts, APP_PAGE), so its name may appear in the rules.
  for (const file of files.filter((f) => !stored.includes(f) && f !== 'sw.js' && f !== 'index.html'))
    if (new RegExp(`[\`'",]${file.replaceAll('.', '\\.')}[\`'",]`).test(worker))
      problems.push(`sw.js would store ${file}`);
}

if (problems.length > 0) {
  for (const problem of problems) process.stderr.write(`✗ ${problem}\n`);
  process.exit(1);
}
const megabytes = files.reduce((sum, file) => sum + statSync(join(DIST, file)).size, 0) / 1048576;
process.stdout.write(
  `✓ release build ready for Cloudflare Pages: ${files.length} files, ${megabytes.toFixed(1)} MiB, headers match, ` +
    `single-page routing, offline list complete, visit counting ${counting ? 'on' : 'off'}\n`,
);
