#!/usr/bin/env node
/**
 * Bundle size regression check — run after `pnpm build`.
 *
 * The mechanism is shared by every package and lives in `scripts/check-bundle-size.mjs` at the repo root. This file holds only
 * what is specific to the Vue package: which bundle to measure and its budget.
 *
 * Fails (non-zero exit) if the published ES bundle's gzipped size grows past the budget without an explicit bump to it in this
 * file. This exists specifically because of the class of regression documented in docs/BUNDLE_ANALYSIS.md — an unnoticed
 * dependency import (e.g. the full `@interactjs/modifiers` barrel, or `element-resize-detector` creeping back in) silently
 * doubling the bundle size between releases.
 *
 * The threshold is deliberately a bit above the current measured size (see docs/BUNDLE_ANALYSIS.md's "Headline numbers"
 * section) — enough headroom for normal, incremental growth, not so much that a real regression slips through. When a
 * *legitimate* increase happens (a new feature that genuinely needs the extra bytes), bump `BUDGET_KB` below in the same PR,
 * with a one-line reason in the commit message.
 */
import path from 'path';
import { fileURLToPath } from 'url';
import { checkBundleSize } from '../../../scripts/check-bundle-size.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Current measured size, re-confirmed via a direct build measurement:
// ~22.3 KB gzip (an earlier docs/BUNDLE_ANALYSIS.md-derived comment here
// claimed ~42.6 KB — that was stale; the real, current bundle is
// meaningfully smaller). 55 KB gives substantial headroom over this
// real baseline for normal, incremental growth before this needs
// another deliberate bump — consider tightening this budget closer to
// the real ~22-25 KB range if a tighter regression gate is wanted.
const BUDGET_KB = 55;

checkBundleSize({
  name: 'keystone-dashboard-layout-vue.es.js',
  target: path.resolve(__dirname, '../dist/keystone-dashboard-layout-vue.es.js'),
  budgetKb: BUDGET_KB,
  buildHint: 'pnpm build',
  regressionHint: 'See docs/BUNDLE_ANALYSIS.md for likely culprits (an unscoped dependency import is the most common cause here historically).',
});
