/**
 * Reads a package's Stryker JSON report and writes the parts worth acting on, replacing the four near-identical
 * `filter-mutation-report.js` scripts the packages each kept (each with a different hard-coded file list).
 *
 * Two outputs, both under `<package>/reports/mutation/`:
 *
 * - Survivors: for each file given, `<file>-survived.json` lists its mutants that were not killed (`Survived`, `NoCoverage`,
 *   `RuntimeError`, `CompileError`), each with its location, mutator and replacement. That is the work list for closing gaps.
 * - Summary: a per-file score table, worst first, written to `summary.txt` and printed. This is the default when no file is
 *   given, and `--summary` adds it alongside survivors.
 *
 * Usage, from the repo root:
 *   node scripts/filter-mutation-report.mjs <package-dir> [--summary] [<file-suffix> ...]
 *
 * Examples:
 *   node scripts/filter-mutation-report.mjs packages/vue
 *   node scripts/filter-mutation-report.mjs packages/vue useGridItemDrag.ts useGridItemResize.ts
 *
 * A file argument is matched against the end of each reported path, so a bare file name is enough.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/** Mutant statuses that mean the test suite did not catch the change. */
const NOT_KILLED = new Set(['Survived', 'NoCoverage', 'RuntimeError', 'CompileError']);

/**
 * Prints a message to stderr and exits non-zero.
 * @param {string} message What went wrong.
 * @returns {never}
 */
function fail(message) {
  console.error(message);
  process.exit(1);
}

const args = process.argv.slice(2);
const wantsSummary = args.includes('--summary');
const positional = args.filter(arg => !arg.startsWith('--'));
const [packageDir, ...targets] = positional;

if(!packageDir) {
  fail('Usage: node scripts/filter-mutation-report.mjs <package-dir> [--summary] [<file-suffix> ...]');
}

const reportDir = path.resolve(packageDir, 'reports', 'mutation');
const reportPath = path.join(reportDir, 'mutation.json');
if(!existsSync(reportPath)) {
  fail(`No mutation report at ${reportPath}. Run the package's mutation test first.`);
}

const report = JSON.parse(readFileSync(reportPath, 'utf8'));

/**
 * Writes `<file>-survived.json` for one target.
 * @param {string} target File name (or path suffix) to look for in the report.
 * @returns {void}
 */
function writeSurvivors(target) {
  const key = Object.keys(report.files).find(candidate => candidate.endsWith(target));
  if(!key) {
    console.log(`No entry found for ${target}`);
    return;
  }
  const survivors = report.files[key].mutants
    .filter(mutant => NOT_KILLED.has(mutant.status))
    .map(mutant => ({ location: mutant.location, mutatorName: mutant.mutatorName, replacement: mutant.replacement, status: mutant.status }));
  const outName = `${path.basename(target).replace(/\.[^.]+$/, '')}-survived.json`;
  writeFileSync(path.join(reportDir, outName), JSON.stringify(survivors, null, 2));
  console.log(`${survivors.length} entries written to reports/mutation/${outName}`);
}

/**
 * Builds the per-file score table, worst score first, and writes it to `summary.txt`.
 * @returns {void}
 */
function writeSummary() {
  const rows = [];
  for(const [filePath, fileData] of Object.entries(report.files)) {
    const mutants = fileData.mutants;
    if(!mutants || mutants.length === 0) {
      continue;
    }
    const counts = {};
    for(const mutant of mutants) {
      counts[mutant.status] = (counts[mutant.status] || 0) + 1;
    }
    const killed = counts.Killed || 0;
    const timeout = counts.Timeout || 0;
    rows.push({
      shortPath: filePath.replace(/^.*[\\/]src[\\/]/, ''),
      total: mutants.length,
      killed,
      timeout,
      survived: counts.Survived || 0,
      noCoverage: counts.NoCoverage || 0,
      errors: (counts.RuntimeError || 0) + (counts.CompileError || 0),
      score: ((killed + timeout) / mutants.length) * 100,
    });
  }
  rows.sort((a, b) => a.score - b.score);

  const rule = `${'-'.repeat(100)}\n`;
  let out = `${'File'.padEnd(45)}${'Score'.padStart(8)}${'Total'.padStart(7)}${'Killed'.padStart(8)}${'Timeout'.padStart(9)}${'Survived'.padStart(10)}${'NoCov'.padStart(7)}${'Errors'.padStart(8)}\n${rule}`;
  let totalMutants = 0;
  let totalKilledLike = 0;
  for(const row of rows) {
    out += `${row.shortPath.padEnd(45)}${`${row.score.toFixed(2)}%`.padStart(8)}${String(row.total).padStart(7)}${String(row.killed).padStart(8)}${String(row.timeout).padStart(9)}${String(row.survived).padStart(10)}${String(row.noCoverage).padStart(7)}${String(row.errors).padStart(8)}\n`;
    totalMutants += row.total;
    totalKilledLike += row.killed + row.timeout;
  }
  const overall = totalMutants > 0 ? ((totalKilledLike / totalMutants) * 100).toFixed(2) : 'N/A';
  out += `${rule}OVERALL: ${overall}% (${totalKilledLike}/${totalMutants} killed+timeout)\n`;

  writeFileSync(path.join(reportDir, 'summary.txt'), out);
  console.log(out);
}

if(wantsSummary || targets.length === 0) {
  writeSummary();
}
targets.forEach(writeSurvivors);
