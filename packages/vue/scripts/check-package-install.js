#!/usr/bin/env node
/**
 * Pack-and-install smoke test for the Vue package — verifies the *published* package works, not just `src/`. Run after
 * `pnpm build`; it checks the built `dist/` output as packaged.
 *
 * The mechanism is shared by every package and lives in `scripts/check-package-install.mjs` at the repo root, where the
 * rationale is written down (every other test imports from source via the `@/` alias, so none exercise `package.json`'s
 * `exports` field the way an installed consumer would; that gap let a real, published-package-breaking bug ship through 98%+
 * source coverage — see docs/REFACTORING.md #46). This file holds only what is specific to Vue.
 *
 * Note: this used to also check a `./core` subpath (the framework-agnostic entry point). That entire directory has since been
 * extracted into its own workspace package, keystone-dashboard-layout-core (see ../core/) — this package no longer ships a
 * `./core` export at all, so there's nothing left here to smoke-test for it. See vite.core.config.js for the full deprecation
 * note.
 *
 * Known, expected limitation until keystone-dashboard-layout-core's own first real npm release: the install rewrites
 * "workspace:*" to a real version number, and npm would then fetch that version of core from the registry, which 404s until
 * core has been published once. The shared check avoids this by installing this repo's own core tarball next to the package.
 */
import path from 'path';
import { fileURLToPath } from 'url';
import { checkPackageInstall } from '../../../scripts/check-package-install.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Kept in sync with packages/vue/src/index.ts — update both together if that file's exports ever change.
const EXPECTED_NAMED_EXPORTS = [
  'GridLayout',
  'GridItem',
  'CustomCloseButton',
  'CustomDragElement',
  'EGridItemEvent',
  'EGridLayoutEvent',
  'useLayoutStorage',
  'serializeLayout',
  'deserializeLayout',
  'useLayoutPresets',
  'readOutsideDropPayload',
  'exportLayoutAsSvg',
  'DEFAULT_ARIA_LABELS',
  'verticalCompactor',
  'noCompactor',
];

checkPackageInstall({
  packageRoot: path.resolve(__dirname, '..'),
  expectedNamedExports: EXPECTED_NAMED_EXPORTS,
  peerInstallSpecs: ['vue@^3'],
});
