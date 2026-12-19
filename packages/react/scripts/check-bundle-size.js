#!/usr/bin/env node
/**
 * Bundle size regression check — run after `pnpm build`.
 *
 * The mechanism is shared by every package and lives in `scripts/check-bundle-size.mjs` at the repo root (originally adapted
 * from the Vue package's own script). This file holds only what is specific to the React package: which bundle to measure and
 * its budget.
 *
 * Fails (non-zero exit) if the published ES bundle's gzipped size grows past the budget without an explicit bump to it in this
 * file. Same rationale as the other packages: an unnoticed dependency import silently doubling the bundle size between releases.
 *
 * IMPORTANT, unverified budget: BUDGET_KB below has never been checked
 * against a real build of this package (this script itself has never
 * been run) — it's a deliberately generous placeholder, not a measured
 * baseline the way Vue's own budget is. Run this once against a real
 * build, note the actual gzipped size in this comment (matching Vue's
 * own "Current measured size" convention), and tighten BUDGET_KB to a
 * real headroom-above-baseline value rather than leaving this guess in
 * place indefinitely.
 */
import path from 'path';
import { fileURLToPath } from 'url';
import { checkBundleSize } from '../../../scripts/check-bundle-size.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Unverified placeholder — see this file's own top comment.
const BUDGET_KB = 60;

checkBundleSize({
  name: 'keystone-dashboard-layout-react.es.js',
  target: path.resolve(__dirname, '../dist/keystone-dashboard-layout-react.es.js'),
  budgetKb: BUDGET_KB,
  buildHint: 'pnpm build',
  unverifiedBudget: true,
});
