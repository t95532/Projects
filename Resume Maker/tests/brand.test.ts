/**
 * The working brand (docs/BRAND_DECISION.md) comes from one place, packages/resume-schema/src/brand.ts. This guards
 * against the previous name reappearing in anything a person reads, and keeps the static page shell in step.
 * Internal identifiers that keep the old name on purpose (database, storage keys, backup format id, package names,
 * build variables) are lower-case "applymate…" or code names like ApplyMateDB, so they are not matched.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_NAME } from '@applymate/resume-schema/brand';

const ROOT = join(import.meta.dirname, '..');
const OLD_NAME = /ApplyMate(?!DB)\b/;

function sourceFiles(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && /\.(tsx?|css|html)$/.test(e.name) && !/\.test\.tsx?$/.test(e.name))
    .map((e) => join(e.parentPath, e.name));
}

describe('brand', () => {
  it('no user-visible text uses the previous product name', () => {
    const files = [
      ...sourceFiles('apps/web/src'),
      ...sourceFiles('packages/render-pdf/src'),
      ...sourceFiles('packages/render-docx/src'),
      join(ROOT, 'apps/web/index.html'),
    ];
    const hits = files.flatMap((file) =>
      readFileSync(file, 'utf8')
        .split('\n')
        .map((line, i) => ({ line: line.trim(), at: `${file}:${i + 1}` }))
        // Comments are for developers and may describe the history.
        .filter(({ line }) => OLD_NAME.test(line) && !/^(\*|\/\/|\/\*)/.test(line))
        .map(({ at }) => at),
    );
    expect(hits).toEqual([]);
  });

  it('the static page shell shows the same name as the app', () => {
    const html = readFileSync(join(ROOT, 'apps/web/index.html'), 'utf8');
    expect(html).toContain(`<title>${APP_NAME}</title>`);
    expect(html).toContain(`content="${APP_NAME} — `);
  });
});
