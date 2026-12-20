import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = import.meta.dirname ?? dirname(fileURLToPath(import.meta.url));

/**
 * Standalone dev server for the e2e Playwright fixture, not a demo app. It imports the library straight from `../src`, with the
 * core package aliased to its own source, so Playwright always exercises current, uncompiled code and needs no prior build.
 */
export default defineConfig({
  root: resolve(__dirname),
  plugins: [svelte({ configFile: resolve(__dirname, '../svelte.config.js') })],
  resolve: {
    alias: [
      { find: '@/core', replacement: resolve(__dirname, '../../core/src') },
      { find: /^keystone-dashboard-layout-core$/, replacement: resolve(__dirname, '../../core/src/index.ts') },
    ],
  },
  server: {
    open: !process.env.CI,
    port: 5176,
    strictPort: true,
  },
  build: {
    outDir: resolve(__dirname, '../dist-e2e-fixture'),
    emptyOutDir: true,
  },
});
