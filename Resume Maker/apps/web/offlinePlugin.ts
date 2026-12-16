import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { build, type Plugin, type ResolvedConfig } from 'vite';
import { APP_PAGE, filesToStore } from './src/offline/offlineRules.ts';

/**
 * Offline use (N11, Phase 9 milestone 5). After the app is built, lists its files, derives a version from their
 * contents, and builds src/offline/serviceWorker.ts into `sw.js` at the root of the output with both filled in.
 * Any change to any built file gives a new version, so visitors pick up each deployment.
 */
export const offlineSupport = (): Plugin => {
  let config: ResolvedConfig | undefined;
  return {
    name: 'applymate-offline',
    apply: 'build',
    configResolved(resolved) {
      config = resolved;
    },
    async closeBundle() {
      if (!config) return;
      const outDir = resolve(config.root, config.build.outDir);
      const files = filesToStore(
        readdirSync(outDir, { recursive: true, withFileTypes: true })
          .filter((entry) => entry.isFile())
          .map((entry) => relative(outDir, join(entry.parentPath, entry.name))),
      );
      const hash = createHash('sha256');
      for (const file of files)
        hash.update(file).update(readFileSync(join(outDir, file === APP_PAGE ? 'index.html' : file)));
      await build({
        configFile: false,
        root: config.root,
        logLevel: 'warn',
        publicDir: false,
        define: {
          BUILD_OFFLINE_FILES: JSON.stringify(files),
          BUILD_OFFLINE_VERSION: JSON.stringify(hash.digest('hex').slice(0, 16)),
        },
        build: {
          outDir,
          emptyOutDir: false,
          copyPublicDir: false,
          sourcemap: false,
          target: config.build.target,
          rolldownOptions: {
            input: resolve(config.root, 'src/offline/serviceWorker.ts'),
            output: { format: 'iife', entryFileNames: 'sw.js' },
          },
        },
      });
    },
  };
};
