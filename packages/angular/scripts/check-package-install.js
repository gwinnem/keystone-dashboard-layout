#!/usr/bin/env node
/**
 * Pack-and-install smoke test for the Angular package — verifies the *published* package works, not just `src/`. Run after
 * `pnpm build`; it checks the built `dist/` output as packaged.
 *
 * The mechanism is shared by every package and lives in `scripts/check-package-install.mjs` at the repo root, where the
 * rationale is written down. This file holds only what is specific to Angular (Angular Package Format via ng-packagr,
 * `@angular/core`/`@angular/common`/`rxjs` as peer dependencies rather than a single UI-framework peer).
 *
 * Packs from THIS package's own root (`packages/angular/`), not from `dist/keystone-dashboard-layout-angular/` directly. The
 * real release pipeline (`changeset publish`, which runs `pnpm publish` from each package's own directory per
 * `.github/workflows/release.yml`) packs and publishes from here, using this directory's `package.json` — whose `files` array
 * already declares `dist/keystone-dashboard-layout-angular/*` as what gets included. Packing from the nested ng-packagr output
 * instead would test a different, non-representative artifact, and that directory isn't even a declared pnpm workspace
 * member, so `pnpm pack` there couldn't reliably resolve the `workspace:*` protocol at all.
 */
import path from 'path';
import { fileURLToPath } from 'url';
import { checkPackageInstall } from '../../../scripts/check-package-install.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Kept in sync with packages/angular/src/index.ts's own export list —
// update both together if that file's own exports ever change.
const EXPECTED_NAMED_EXPORTS = [
  'GridLayoutComponent',
  'GridItemComponent',
  'GridItemHeaderDirective',
  'GridLayoutStorageService',
  'GridLayoutPresetsService',
  'GridItemDragHandleComponent',
  'GridItemCloseButtonComponent',
];

checkPackageInstall({
  packageRoot: path.resolve(__dirname, '..'),
  buildOutput: path.join('dist', 'keystone-dashboard-layout-angular'),
  expectedNamedExports: EXPECTED_NAMED_EXPORTS,
  // Angular libraries ship partially compiled and are normally finished by the Angular linker during an app build. A plain
  // Node import has no linker, so Angular falls back to JIT, which needs `@angular/compiler` loaded BEFORE anything else is
  // imported (otherwise: "JIT compilation failed for injectable [class PlatformLocation]"). It is not a dependency or peer of
  // @angular/core/common, so it is installed explicitly and imported first.
  importFirst: ['@angular/compiler'],
  peerInstallSpecs: ['@angular/core@^19', '@angular/common@^19', '@angular/compiler@^19', 'rxjs@^7', 'zone.js@^0.15'],
});
