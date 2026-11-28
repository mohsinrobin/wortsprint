import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Writes dist/sw.js from src/sw.js, with the list of files this build needs to start offline. */
function serviceWorker(): Plugin {
  return {
    name: 'wortsprint-service-worker',
    apply: 'build',
    generateBundle(_, bundle) {
      // Scripts, styles and the Latin fonts. Other font subsets are cached when a page first uses them.
      const built = Object.keys(bundle).filter((f) => /\.(js|css)$/.test(f) || /-latin-(ext-)?\d+-normal-[\w-]+\.woff2$/.test(f));
      const shell = ['./', 'manifest.webmanifest', ...readdirSync('public/icons').map((f) => `icons/${f}`), ...built];
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: readFileSync('src/sw.js', 'utf8').replace('__ASSETS__', JSON.stringify(shell)) });
    },
  };
}

export default defineConfig({
  // Relative base so the build works under any GitHub Pages repo path.
  base: './',
  plugins: [react(), serviceWorker()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
} as never);
