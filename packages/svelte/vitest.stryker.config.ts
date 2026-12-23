import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { configDefaults, defineConfig } from 'vitest/config';
import { coreAliases, packageRoot } from './vitest.config';

/**
 * Vitest configuration for the Stryker mutation run only (`stryker.conf.json` points at it).
 *
 * It is a single flat project (the normal config has a `dom` and an `ssr` project), so Stryker's runner has one environment to
 * drive. Stryker copies the monorepo into a sandbox minus the folders `stryker.conf.json` ignores (the other framework packages
 * among them). These four specs do not check the `src/components/Grid/*.ts` and `src/persistence/*.ts` modules Stryker mutates,
 * and some need things the sandbox leaves out, so none of them belong in the mutation run; the normal unit run still runs them:
 *  - `declaration-extensions.spec.ts` runs the package's declaration-fixing build script,
 *  - `static-exports.spec.ts` runs the shared pack-install check from the repo root,
 *  - `styles.spec.ts` compares the Svelte stylesheet with the React package's (the sandbox has no React package),
 *  - `ssr.spec.ts` needs the node environment of the `ssr` project.
 */
export default defineConfig({
  root: packageRoot,
  plugins: [svelte(), svelteTesting()],
  resolve: {
    alias: coreAliases,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    passWithNoTests: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.{test,spec}.ts'],
    exclude: [
      ...configDefaults.exclude,
      'tests/unit/declaration-extensions.spec.ts',
      'tests/unit/static-exports.spec.ts',
      'tests/unit/styles.spec.ts',
      'tests/unit/ssr.spec.ts',
    ],
  },
});
