#!/usr/bin/env node
/**
 * Pack-and-install smoke test for the Svelte package, run after `pnpm build`. It checks the built `dist/` output as packaged.
 *
 * The mechanism is shared by every package and lives in `scripts/check-package-install.mjs` at the repo root. This file holds only
 * what is specific to Svelte: its expected exports and its peer dependency.
 */
import path from 'path';
import { fileURLToPath } from 'url';
import { checkPackageInstall } from '../../../scripts/check-package-install.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Kept in sync with packages/svelte/src/index.ts's own export list; update both together.
const EXPECTED_NAMED_EXPORTS = ['GridLayout', 'GridItem', 'useGridContext'];

checkPackageInstall({
  packageRoot: path.resolve(__dirname, '..'),
  expectedNamedExports: EXPECTED_NAMED_EXPORTS,
  peerInstallSpecs: ['svelte@^5'],
  // The built entry imports `.svelte` files, which plain Node cannot load, so the names are read from its export statements.
  staticExportCheck: true,
});
