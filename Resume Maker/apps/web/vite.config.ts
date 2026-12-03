import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Where the app is served. '/' locally and on Cloudflare Pages; '/Projects/' for the GitHub Pages test site
  // (set by the deploy workflow through APPLYMATE_BASE).
  base: process.env['APPLYMATE_BASE'] ?? '/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true, // fail loudly instead of silently moving to another port
    host: 'localhost', // not exposed on the local network
    // Build and test output is rewritten by every test run (thousands of files in dist-e2e); watching it kept the
    // dev server and the open app tab busy for hours (Phase 8 M3).
    watch: { ignored: ['**/dist/**', '**/dist-e2e/**', '**/test-results/**', '**/playwright-report/**', '**/*.log'] },
  },
  preview: { port: 4173, strictPort: true, host: 'localhost' },
  build: {
    target: 'es2023',
    sourcemap: true,
  },
});
