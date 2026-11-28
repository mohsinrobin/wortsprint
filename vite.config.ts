import { createHash } from 'node:crypto';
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

/** Adds a Content-Security-Policy meta tag to the built page. GitHub Pages cannot send headers,
 *  so this is the only way to block injected scripts and any request to another site (the
 *  Privacy page promises none). The inline theme script is allowed by its hash. */
function contentSecurityPolicy(): Plugin {
  let payUrl = '';
  return {
    name: 'wortsprint-csp',
    apply: 'build',
    configResolved(config) {
      // Only a local test build with the dummy payment server (decision 0022) may call it.
      payUrl = config.env.VITE_PAY_KEY && config.env.VITE_PAY_URL ? ` ${new URL(config.env.VITE_PAY_URL).origin}` : '';
    },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
        const policy = [
          "default-src 'self'",
          `script-src 'self' ${hashes.join(' ')}`,
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data:",
          "font-src 'self'",
          `connect-src 'self'${payUrl}`,
          "manifest-src 'self'",
          "worker-src 'self'",
          "object-src 'none'",
          "base-uri 'none'",
          "form-action 'none'",
        ].join('; ');
        return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`);
      },
    },
  };
}

export default defineConfig({
  // Relative base so the build works under any GitHub Pages repo path.
  base: './',
  plugins: [react(), serviceWorker(), contentSecurityPolicy()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
} as never);
