import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { defineConfig } from 'vitest/config';

const __dirname = import.meta.dirname ?? dirname(fileURLToPath(import.meta.url));

/** This package's folder; `vitest.stryker.config.ts` anchors to the same place. */
export const packageRoot = __dirname;

/** Points the core package at its own source tree; shared with `vitest.stryker.config.ts`. */
export const coreAliases = [
  { find: '@/core', replacement: resolve(__dirname, '../core/src') },
  // The cross-grid registry is published as its own subpath, not through the barrel, so it needs its own alias to stay on source.
  { find: /^keystone-dashboard-layout-core\/gridlayout\/helpers\/cross-grid-registry$/, replacement: resolve(__dirname, '../core/src/gridlayout/helpers/cross-grid-registry.ts') },
  { find: /^keystone-dashboard-layout-core$/, replacement: resolve(__dirname, '../core/src/index.ts') },
];

/** The one spec that renders on the server; it runs in its own project (see the comment below). */
const SSR_SPEC = 'tests/unit/ssr.spec.ts';

/**
 * Vitest configuration for keystone-dashboard-layout-svelte.
 *
 * The aliases point the core package at its own source tree, so a unit run never needs a prior `pnpm build` of core
 * (core's own sources import through `@/core`). Tests live in `tests/`, outside `src/`, so `svelte-package` never publishes them.
 *
 * There are two projects. `dom` runs every spec in jsdom with `svelteTesting()`, which selects Svelte's browser build and
 * registers automatic cleanup. `ssr` runs only the server-rendering spec in plain node with the plain Svelte plugin: with the
 * browser build, `render` from `svelte/server` would call the client's `setContext` and throw, and a server render must be
 * checked against the build a server really uses.
 *
 * The 90% thresholds match every other package in this monorepo; do not lower them.
 */
export default defineConfig({
  // Anchored to this file, not to the process cwd: the mutation run starts at the monorepo root (see stryker.conf.json), and the
  // relative `include` and `setupFiles` below must still resolve against this package.
  root: __dirname,
  resolve: {
    alias: coreAliases,
  },
  test: {
    globals: true,
    passWithNoTests: true,
    projects: [
      {
        extends: true,
        plugins: [svelte(), svelteTesting()],
        test: {
          name: 'dom',
          environment: 'jsdom',
          setupFiles: ['./tests/setup.ts'],
          include: ['tests/**/*.{test,spec}.ts'],
          exclude: ['**/node_modules/**', SSR_SPEC],
        },
      },
      {
        extends: true,
        plugins: [svelte()],
        test: {
          name: 'ssr',
          environment: 'node',
          include: [SSR_SPEC],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.{ts,svelte}'],
      exclude: [
        // Pure type declarations and the public barrel: no logic of their own.
        'src/**/*.interface.ts',
        'src/index.ts',
      ],
      thresholds: {
        lines: 90,
        functions: 90,
        branches: 90,
        statements: 90,
      },
    },
  },
});
