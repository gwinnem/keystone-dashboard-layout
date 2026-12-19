#!/usr/bin/env node
/**
 * Pack-and-install smoke test for the React package — verifies the *published* package works, not just `src/`. Run after
 * `pnpm build`; it checks the built `dist/` output as packaged.
 *
 * The mechanism is shared by every package and lives in `scripts/check-package-install.mjs` at the repo root, where the
 * rationale is written down. This file holds only what is specific to React: its expected exports and its peer dependencies.
 */
import path from 'path';
import { fileURLToPath } from 'url';
import { checkPackageInstall } from '../../../scripts/check-package-install.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Kept in sync with packages/react/src/index.ts's own export list —
// update both together if that file's own exports ever change.
const EXPECTED_NAMED_EXPORTS = [
  'GridLayout',
  'GridItem',
  'GridItemDragHandle',
  'GridItemCloseButton',
  'useLayoutStorage',
  'useLayoutPresets',
];

checkPackageInstall({
  packageRoot: path.resolve(__dirname, '..'),
  expectedNamedExports: EXPECTED_NAMED_EXPORTS,
  peerInstallSpecs: ['react@^19', 'react-dom@^19'],
});
