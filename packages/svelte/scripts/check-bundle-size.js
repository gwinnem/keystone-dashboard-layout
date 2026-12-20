#!/usr/bin/env node
/**
 * Bundle size regression check for the Svelte package, run after `pnpm build`.
 *
 * The mechanism is shared by every package and lives in `scripts/check-bundle-size.mjs` at the repo root. `svelte-package` does
 * not bundle, so the measured file is the compiled entry `dist/index.js`; the budget covers that file only.
 *
 * Budget: measured against a real build, `dist/index.js` is 0.65 KB raw / 0.33 KB gzip (it only re-exports the components and
 * helpers). BUDGET_KB is a small headroom above that gzip size, so a new import pulled into the entry trips the check.
 */
import path from 'path';
import { fileURLToPath } from 'url';
import { checkBundleSize } from '../../../scripts/check-bundle-size.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const BUDGET_KB = 1;

checkBundleSize({
  name: 'keystone-dashboard-layout-svelte index.js',
  target: path.resolve(__dirname, '../dist/index.js'),
  budgetKb: BUDGET_KB,
  buildHint: 'pnpm build',
});
