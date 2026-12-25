import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = import.meta.dirname ?? dirname(fileURLToPath(import.meta.url));

/**
 * Standalone dev server (and production build, which Playwright serves) for the e2e fixture, not a demo app. It imports the library straight from `../src`, with the
 * core package aliased to its own source, so Playwright always exercises current, uncompiled code and needs no prior build.
 */
export default defineConfig({
  root: resolve(__dirname),
  plugins: [svelte({ configFile: resolve(__dirname, '../svelte.config.js') })],
  resolve: {
    alias: [
      { find: '@/core', replacement: resolve(__dirname, '../../core/src') },
      // The cross-grid registry is published as its own subpath, not through the barrel, so it needs its own alias to stay on source.
      { find: /^keystone-dashboard-layout-core\/gridlayout\/helpers\/cross-grid-registry$/, replacement: resolve(__dirname, '../../core/src/gridlayout/helpers/cross-grid-registry.ts') },
      { find: /^keystone-dashboard-layout-core$/, replacement: resolve(__dirname, '../../core/src/index.ts') },
    ],
  },
  server: {
    // Never opens a browser tab: Playwright drives its own browsers. The port is shared with playwright.config.ts through `E2E_PORT`.
    open: false,
    port: Number(process.env.E2E_PORT ?? 5186),
    strictPort: true,
  },
  // `vite preview` serves the production build of the fixture, which is what the e2e run uses; same port as the dev server.
  preview: {
    open: false,
    // The IPv4 loopback address, not `localhost`: Firefox can try `::1` first and get a refused connection on the first page load, so the
    // server, the Playwright `baseURL` and the server's readiness URL all name `127.0.0.1`.
    host: '127.0.0.1',
    port: Number(process.env.E2E_PORT ?? 5186),
    strictPort: true,
  },
  build: {
    outDir: resolve(__dirname, '../dist-e2e-fixture'),
    emptyOutDir: true,
  },
});
