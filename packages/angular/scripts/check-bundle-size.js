#!/usr/bin/env node
/**
 * Bundle size regression check — run after `pnpm build`.
 *
 * The mechanism is shared by every package and lives in `scripts/check-bundle-size.mjs` at the repo root. This file holds only
 * what is specific to the Angular package: what to measure, and its budget.
 *
 * Measured differently from Vue and React, which gzip one specific, known bundle file, since each has a `main`/`module` field
 * naming an exact filename. This package's own build (`ng-packagr`, Angular Package Format) doesn't offer an equally certain
 * single filename to point at without actually running the build first — `ng-package.json`'s own `lib.flatModuleFile` is
 * unset, so the generated FESM2022 bundle's own exact name isn't knowable from configuration alone. Rather than hardcode a
 * guessed filename that might not exist, this points the shared check at the whole package output directory, which sums the
 * gzipped size of every file under it (source maps excluded) — a coarser measure, but one that doesn't depend on knowing
 * ng-packagr's own internal naming.
 *
 * IMPORTANT, unverified budget: BUDGET_KB below has never been checked
 * against a real build of this package (this script itself has never
 * been run). Run it once for real, note the actual measured total in
 * this comment, and tighten BUDGET_KB to a real headroom-above-baseline
 * value rather than leaving this guess in place indefinitely.
 */
import path from 'path';
import { fileURLToPath } from 'url';
import { checkBundleSize } from '../../../scripts/check-bundle-size.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Unverified placeholder — see this file's own top comment.
const BUDGET_KB = 150;

checkBundleSize({
  name: 'keystone-dashboard-layout-angular',
  target: path.resolve(__dirname, '../dist/keystone-dashboard-layout-angular'),
  budgetKb: BUDGET_KB,
  buildHint: 'pnpm build',
  unverifiedBudget: true,
});
