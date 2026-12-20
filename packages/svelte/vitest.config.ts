import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { defineConfig } from 'vitest/config';

const __dirname = import.meta.dirname ?? dirname(fileURLToPath(import.meta.url));

/**
 * Vitest configuration for keystone-dashboard-layout-svelte.
 *
 * The two aliases point the core package at its own source tree, so a unit run never needs a prior `pnpm build` of core
 * (core's own sources import through `@/core`). `svelteTesting()` selects Svelte's browser build and registers automatic
 * cleanup. Tests live in `tests/`, outside `src/`, so `svelte-package` never publishes them.
 *
 * The 90% thresholds match every other package in this monorepo; do not lower them.
 */
export default defineConfig({
  // Anchored to this file, not to the process cwd: the mutation run starts at the monorepo root (see stryker.conf.json), and the
  // relative `include` and `setupFiles` below must still resolve against this package.
  root: __dirname,
  plugins: [svelte(), svelteTesting()],
  resolve: {
    alias: [
      { find: '@/core', replacement: resolve(__dirname, '../core/src') },
      { find: /^keystone-dashboard-layout-core$/, replacement: resolve(__dirname, '../core/src/index.ts') },
    ],
  },
  test: {
    environment: 'jsdom',
    globals: true,
    passWithNoTests: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.{test,spec}.ts'],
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
