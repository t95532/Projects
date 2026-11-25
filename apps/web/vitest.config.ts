import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      name: 'web',
      environment: 'jsdom',
      include: ['src/**/*.test.{ts,tsx}'],
      // Component tests are user journeys in jsdom (lazy routes compiled on first import, dozens of
      // simulated keystrokes). On the 8 GB dev machine under memory pressure they can take several times
      // longer than usual. Time budgets, not retries: every assertion still runs.
      testTimeout: 20_000,
      setupFiles: ['./src/test/setup.ts'],
    },
  }),
);
