/**
 * Re-creates the PDF reference images (tests/documents/golden) after an INTENDED visual change.
 * Review the changed images in the diff before committing them.
 */
import { spawnSync } from 'node:child_process';

const r = spawnSync('pnpm', ['exec', 'vitest', 'run', 'tests/documents/visual.test.ts'], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, UPDATE_GOLDEN: '1' },
});
process.exit(r.status ?? 1);
