import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';
import baseConfig from './vitest.config';

/**
 * Vitest configuration for the Stryker mutation run only (`stryker.conf.json` points at it).
 *
 * Stryker copies the monorepo into a sandbox minus the folders `stryker.conf.json` ignores (the other framework packages among
 * them). These three specs check the build tooling and the stylesheet, not the `src/components/Grid/*.ts` modules Stryker mutates,
 * and `styles.spec.ts` needs the React package that the sandbox leaves out, so none of them belong in the mutation run; the
 * normal unit run still runs them:
 *  - `declaration-extensions.spec.ts` runs the package's declaration-fixing build script,
 *  - `static-exports.spec.ts` runs the shared pack-install check from the repo root,
 *  - `styles.spec.ts` compares the Svelte stylesheet with the React package's.
 */
export default mergeConfig(
  baseConfig,
  defineConfig({
    test: {
      exclude: [...configDefaults.exclude, 'tests/unit/declaration-extensions.spec.ts', 'tests/unit/static-exports.spec.ts', 'tests/unit/styles.spec.ts'],
    },
  }),
);
