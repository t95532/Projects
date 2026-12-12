import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'documents',
          include: ['packages/**/*.test.ts', 'tests/**/*.test.ts'],
          environment: 'node',
          testTimeout: 60_000,
          // One process per test file: performance.test.ts measures its own process's processor time.
          pool: 'forks',
        },
      },
      'apps/web/vitest.config.ts',
    ],
  },
});
