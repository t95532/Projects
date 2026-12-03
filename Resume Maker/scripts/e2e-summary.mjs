/**
 * Summarises a Playwright JSON report: counts per project and the first error line of each failure.
 * Usage: playwright test --reporter=json > test-results/e2e.json; node scripts/e2e-summary.mjs test-results/e2e.json
 */
import { readFileSync } from 'node:fs';
import { stripVTControlCharacters } from 'node:util';

const report = JSON.parse(readFileSync(process.argv[2] ?? 'test-results/e2e.json', 'utf8'));
const byProject = {};
const failures = [];

function walk(suite, titles) {
  for (const s of suite.suites ?? []) walk(s, [...titles, s.title]);
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests) {
      const p = (byProject[t.projectName] ??= { passed: 0, failed: 0, skipped: 0, flaky: 0 });
      const status = t.status === 'expected' ? 'passed' : t.status === 'unexpected' ? 'failed' : t.status;
      p[status] = (p[status] ?? 0) + 1;
      if (status === 'failed') {
        const err = t.results.at(-1)?.error?.message ?? '';
        const firstLine =
          stripVTControlCharacters(err)
            .split('\n')
            .find((l) => l.trim()) ?? '';
        failures.push(`[${t.projectName}] ${[...titles, spec.title].filter(Boolean).join(' › ')}\n    ${firstLine}`);
      }
    }
  }
}
walk(report, []);
console.table(byProject);
if (failures.length) console.log(`\nFailures (${failures.length}):\n` + failures.join('\n'));
process.exit(failures.length ? 1 : 0);
