/**
 * Bundle size regression check, shared by every package's `scripts/check-bundle-size.js`.
 *
 * Fails (non-zero exit) when the gzipped size of a package's published output grows past a budget without an explicit bump to
 * that budget. It exists for the class of regression where an unnoticed dependency import silently doubles a bundle between
 * releases.
 *
 * The mechanism lives here once; each package keeps its own thin wrapper holding only what is genuinely package-specific: which
 * output to measure, the budget, and the history behind that budget. The wrapper stays at the same path
 * (`packages/<name>/scripts/check-bundle-size.js`), so the `check:bundle-size` package scripts and CI steps are unchanged.
 *
 * Usage (from a package's check-bundle-size.js):
 *   checkBundleSize({ name, target, budgetKb, buildHint });
 *
 * Run it after the package has been built.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

/**
 * Formats a byte count as kilobytes with two decimals.
 * @param {number} bytes Size in bytes.
 * @returns {string} The size in KB, e.g. `"22.30"`.
 */
function formatKb(bytes) {
  return (bytes / 1024).toFixed(2);
}

/**
 * Lists every file under a directory, recursively, leaving out source maps (they are debug metadata, not something a consumer
 * downloads at runtime).
 * @param {string} dir Directory to walk.
 * @returns {string[]} Absolute paths of the files found.
 */
function collectFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const fullPath = path.join(dir, entry.name);
    if(entry.isDirectory()) {
      return collectFiles(fullPath);
    }
    return entry.name.endsWith('.map') ? [] : [fullPath];
  });
}

/**
 * Measures a build output against a gzip budget and exits non-zero when it is over.
 *
 * @param {object} options
 * @param {string} options.name Label printed in the report, e.g. `keystone-dashboard-layout-vue.es.js`.
 * @param {string} options.target Absolute path of what to measure. A file is gzipped on its own; a directory is measured as the
 *   sum of every file under it (for a build, such as ng-packagr's, whose bundle file name is not known from configuration).
 * @param {number} options.budgetKb Gzipped size, in KB, above which the check fails.
 * @param {string} [options.buildHint] Command to suggest when the build output is missing. Defaults to `pnpm build`.
 * @param {boolean} [options.unverifiedBudget] True when `budgetKb` is a placeholder never checked against a real build; the
 *   report says so, so the number is not mistaken for a measured baseline.
 * @param {string} [options.regressionHint] Extra advice printed on failure, for example where to look for the usual culprits.
 * @returns {void}
 */
export function checkBundleSize({ name, target, budgetKb, buildHint = 'pnpm build', unverifiedBudget = false, regressionHint = '' }) {
  if(!existsSync(target)) {
    console.error(`[bundle-size] Expected build output not found at ${target}`);
    console.error(`[bundle-size] Run \`${buildHint}\` first.`);
    process.exit(1);
  }

  const isDirectory = readdirSafe(target) !== null;
  const files = isDirectory ? collectFiles(target) : [target];

  let rawBytes = 0;
  let gzipBytes = 0;
  for(const file of files) {
    const raw = readFileSync(file);
    rawBytes += raw.length;
    gzipBytes += gzipSync(raw, { level: 9 }).length;
  }

  const budgetBytes = budgetKb * 1024;
  const scope = isDirectory ? ` (${files.length} files)` : '';
  const summed = isDirectory ? " (summed, not a single-file bundle — see this package's own wrapper script)" : '';

  console.log(`[bundle-size] ${name}${scope}: ${formatKb(rawBytes)} KB raw / ${formatKb(gzipBytes)} KB gzip${summed}`);
  console.log(`[bundle-size] Budget: ${budgetKb} KB gzip${unverifiedBudget ? " (unverified placeholder — see this package's own wrapper script)" : ''}`);

  if(gzipBytes > budgetBytes) {
    console.error('');
    console.error(`[bundle-size] FAILED: ${formatKb(gzipBytes)} KB gzip exceeds the ${budgetKb} KB budget (over by ${formatKb(gzipBytes - budgetBytes)} KB).`);
    console.error(
      '[bundle-size] If this growth is expected (a real feature that needs the extra bytes), bump BUDGET_KB in this package\'s ' +
        `scripts/check-bundle-size.js in the same change, with a reason.${regressionHint ? ` ${regressionHint}` : ''}`,
    );
    process.exit(1);
  }

  console.log(`[bundle-size] OK — ${formatKb(budgetBytes - gzipBytes)} KB under budget.`);
}

/**
 * Tells a directory from a file without throwing.
 * @param {string} target Path to inspect.
 * @returns {import('node:fs').Dirent[] | null} The directory's entries, or `null` when the path is not a directory.
 */
function readdirSafe(target) {
  try {
    return readdirSync(target, { withFileTypes: true });
  } catch {
    return null;
  }
}
