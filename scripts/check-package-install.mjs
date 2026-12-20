/**
 * Pack-and-install smoke test, shared by every package's `scripts/check-package-install.js`.
 *
 * It verifies the PUBLISHED package works, not just `src/`. Every other test here imports from source through the `@/`
 * alias, so none of them go through `package.json`'s `exports` field the way a real `npm install`ed consumer does. That gap let
 * a published-package-breaking bug ship through high source coverage: `exports` pointed at a file that did not exist.
 * "Coverage of `src/`" and "the published artifact resolves" are different claims, and only this check makes the second one.
 *
 * What it does:
 *   1. `pnpm pack` the package. `pnpm`, not `npm`: the package's `workspace:*` dependency on core is a pnpm protocol, which
 *      `npm pack` would copy into the tarball verbatim and a later `npm install` of it would then reject. `pnpm pack`
 *      rewrites it to a real version, as `pnpm publish` does, so the tarball matches what a release would contain.
 *   2. Install the tarball, with this repo's own core tarball next to it (see `packLocalCore`), into a scratch directory with no
 *      shared node_modules and no source aliasing. This step deliberately uses plain `npm`: it simulates a consumer on npm.
 *   3. Resolve every `exports` subpath through Node, then import the main entry and confirm the expected named exports exist.
 *   4. Check the published `.d.ts` files (see `check-declarations.mjs`).
 *
 * The mechanism lives here once; each package keeps a thin wrapper at `packages/<name>/scripts/check-package-install.js`
 * holding only what is package-specific (its expected exports and its peer dependencies), so the `check:package-install`
 * package scripts and CI steps are unchanged.
 *
 * Usage (from a package's check-package-install.js):
 *   checkPackageInstall({ packageRoot, expectedNamedExports, peerInstallSpecs });
 *
 * Run it after the package has been built.
 */
import { execFileSync, execSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { checkDeclarations, packLocalCore } from './check-declarations.mjs';

/**
 * Prints a progress line.
 * @param {string} message Text to print.
 * @returns {void}
 */
function log(message) {
  console.log(`[pack-install-smoke] ${message}`);
}

/**
 * Prints a failure and exits non-zero.
 * @param {string} message What went wrong.
 * @returns {never}
 */
function fail(message) {
  console.error(`[pack-install-smoke] FAILED: ${message}`);
  process.exit(1);
}

/**
 * Picks the `exports` subpaths that `require.resolve` can meaningfully be asked about. Skipped: wildcard patterns (such as
 * core's `./types/*`, which is not a single resolvable file) and entries that only carry a `types` condition (declarations are
 * checked separately, by `checkDeclarations`).
 * @param {Record<string, unknown>} exportsMap The package's `exports` field.
 * @returns {string[]} Subpath keys to resolve.
 */
function resolvableSubpaths(exportsMap) {
  return Object.keys(exportsMap).filter(subpath => {
    if(subpath.includes('*')) {
      return false;
    }
    const entry = exportsMap[subpath];
    if(typeof entry === 'string') {
      return true;
    }
    return Boolean(entry) && ['import', 'require', 'default'].some(condition => condition in entry);
  });
}

/**
 * Lists the names a built ES module exports, by reading its source text. Used for a package whose entry cannot be imported by plain
 * Node (Svelte's imports `.svelte` files, which only a bundler understands). Handles `export { a, b as c } from '...'` and
 * `export const|let|var|function|class name`; `export *` is not followed, so such a package must list its names explicitly.
 * @param {string} source The text of the built entry file.
 * @returns {Set<string>} The exported names.
 */
export function listStaticExports(source) {
  const names = new Set();
  for(const match of source.matchAll(/export\s*\{([^}]*)\}/g)) {
    for(const part of match[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/).pop()?.trim();
      if(name) {
        names.add(name);
      }
    }
  }
  for(const match of source.matchAll(/export\s+(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/g)) {
    names.add(match[1]);
  }
  return names;
}

/**
 * Picks the file the `.` subpath of an `exports` map points at: a plain string, else the `import`, `default` or `svelte` condition.
 * @param {Record<string, unknown>} exportsMap The package's `exports` field.
 * @returns {string | undefined} The relative path, or undefined when the entry has no file.
 */
function mainEntryPath(exportsMap) {
  const entry = exportsMap['.'];
  if(typeof entry === 'string') {
    return entry;
  }
  return ['import', 'default', 'svelte'].map(condition => entry?.[condition]).find(value => typeof value === 'string');
}

/**
 * Packs, installs and inspects one package as a consumer would.
 *
 * @param {object} options
 * @param {string} options.packageRoot Absolute path of the package (`packages/<name>`).
 * @param {string[]} options.expectedNamedExports Names the main entry must export after a real import. Keep in sync with the
 *   package's own `src/index.ts`.
 * @param {string[]} [options.peerInstallSpecs] Extra packages to install next to the tarball, with a version range, such as
 *   `react@^19`. The package's peer dependencies, which a consumer would already have.
 * @param {string[]} [options.importFirst] Modules to import before the package, for a package that cannot load without them.
 *   Angular needs `@angular/compiler` loaded first: partially compiled libraries are finished by the Angular linker during an
 *   app build, and a plain Node import has none, so Angular falls back to JIT, which needs the compiler present.
 * @param {string} [options.buildOutput] Path, relative to the package, that must exist after a build. Defaults to `dist`.
 * @param {boolean} [options.installLocalCore] Whether to install this repo's own core next to the package. True for every
 *   framework package; false for core itself, which has no dependency on it.
 * @param {boolean} [options.staticExportCheck] Check the named exports by reading the built entry's text instead of importing it.
 *   For a package whose entry plain Node cannot load (Svelte: it imports `.svelte` files). Defaults to false.
 * @returns {void}
 */
export function checkPackageInstall({
  packageRoot,
  expectedNamedExports,
  peerInstallSpecs = [],
  importFirst = [],
  buildOutput = 'dist',
  installLocalCore = true,
  staticExportCheck = false,
}) {
  if(!existsSync(path.join(packageRoot, buildOutput))) {
    fail(`Expected build output not found at ${buildOutput}/. Run \`pnpm build\` first.`);
  }

  const pkg = JSON.parse(readFileSync(path.join(packageRoot, 'package.json'), 'utf-8'));
  let scratchDir;
  let tarballName;

  try {
    log('Packing tarball...');
    execSync('pnpm pack', { cwd: packageRoot });
    tarballName = `${pkg.name.replace(/^@/, '').replace(/\//g, '-')}-${pkg.version}.tgz`;
    const tarballPath = path.join(packageRoot, tarballName);
    if(!existsSync(tarballPath)) {
      fail(`Expected tarball not found after \`pnpm pack\`: ${tarballName}`);
    }

    scratchDir = mkdtempSync(path.join(tmpdir(), 'pack-install-smoke-'));
    log(`Installing into scratch directory: ${scratchDir}`);

    const scratchTarball = path.join(scratchDir, tarballName);
    copyFileSync(tarballPath, scratchTarball);
    const tarballs = installLocalCore ? [packLocalCore({ packageRoot, scratchDir, log }), scratchTarball] : [scratchTarball];

    execSync('npm init -y', { cwd: scratchDir, stdio: 'ignore' });
    const installArgs = [...tarballs.map(tarball => JSON.stringify(tarball)), ...peerInstallSpecs].join(' ');
    try {
      execSync(`npm install ${installArgs}`, { cwd: scratchDir, encoding: 'utf-8' });
    } catch(err) {
      // Surface npm's own output in full: without it a failure reads only "Command failed" with nothing to diagnose.
      fail(`npm install into the scratch directory failed:\n${err.stdout || ''}\n${err.stderr || ''}`);
    }

    const installedRoot = path.join(scratchDir, 'node_modules', pkg.name);
    if(!existsSync(installedRoot)) {
      fail(`Package did not install to the expected location: ${installedRoot}`);
    }

    // Ask Node to resolve each declared subpath against the installed package, rather than reading package.json and assuming.
    const subpaths = resolvableSubpaths(pkg.exports || {});
    log(`Checking ${subpaths.length} exports subpath(s): ${subpaths.join(', ')}`);
    for(const subpath of subpaths) {
      const specifier = subpath === '.' ? pkg.name : `${pkg.name}/${subpath.replace(/^\.\//, '')}`;
      try {
        execFileSync('node', ['-e', `console.log(require.resolve(${JSON.stringify(specifier)}))`], { cwd: scratchDir, encoding: 'utf-8' });
        log(`  OK: "${subpath}" -> resolves`);
      } catch(err) {
        fail(`"${subpath}" (specifier "${specifier}") did not resolve.\n${err.stdout || err.message}`);
      }
    }

    if(staticExportCheck) {
      // The entry cannot be imported by plain Node, so read the built file's export statements instead.
      log('Checking named exports on the main entry (static, the entry is not importable by plain Node)...');
      const entryRelative = mainEntryPath(pkg.exports || {});
      if(!entryRelative) {
        fail('The "." subpath of "exports" has no file to read.');
      }
      const exported = listStaticExports(readFileSync(path.join(installedRoot, entryRelative), 'utf-8'));
      const absent = expectedNamedExports.filter(name => !exported.has(name));
      if(absent.length > 0) {
        fail(`Missing named exports in ${entryRelative}: ${absent.join(', ')}`);
      }
      log(`  OK: all expected named exports present: ${expectedNamedExports.join(', ')}`);
    } else {
      // Beyond resolution: the named exports must be present after a real import, not just the file existing.
      log('Checking named exports on the main entry...');
      const preImports = importFirst.map(moduleName => `import(${JSON.stringify(moduleName)})`);
      const importChain = [...preImports, `import(${JSON.stringify(pkg.name)})`].reduce(
        (chain, step, index) => (index === 0 ? step : `${chain}.then(() => ${step})`),
        '',
      );
      const checkScript = `
        ${importChain}.then((mod) => {
          const expected = ${JSON.stringify(expectedNamedExports)};
          const missing = expected.filter((name) => !(name in mod));
          if (missing.length > 0) {
            console.error('Missing named exports: ' + missing.join(', '));
            process.exit(1);
          }
          console.log('All expected named exports present: ' + expected.join(', '));
        }).catch((err) => {
          console.error('Import failed: ' + err.message);
          process.exit(1);
        });
      `;
      execFileSync('node', ['--input-type=module', '-e', checkScript], { cwd: scratchDir, encoding: 'utf-8', stdio: 'inherit' });
    }

    // Declarations: every relative specifier must stay inside the package, and every keystone-dashboard-layout-core/...
    // specifier must resolve against the installed core.
    const dtsProblems = checkDeclarations({ installedRoot, scratchDir, log });
    if(dtsProblems.length > 0) {
      fail(`Published .d.ts files are broken (${dtsProblems.length}):\n  - ${dtsProblems.join('\n  - ')}`);
    }
    log('  OK: all .d.ts specifiers resolve');

    // Core is the package GitHub issue #10 was reported against and has no pack-and-install smoke test of its own, so the core
    // tarball installed next to this package gets the same declaration check.
    if(installLocalCore) {
      const coreProblems = checkDeclarations({
        installedRoot: path.join(scratchDir, 'node_modules', 'keystone-dashboard-layout-core'),
        scratchDir,
        log,
      });
      if(coreProblems.length > 0) {
        fail(`Published keystone-dashboard-layout-core .d.ts files are broken (${coreProblems.length}):\n  - ${coreProblems.join('\n  - ')}`);
      }
      log('  OK: all core .d.ts specifiers resolve');
    }

    log('All checks passed — the published package resolves and imports correctly.');
  } catch(err) {
    fail(err.message || String(err));
  } finally {
    if(tarballName && existsSync(path.join(packageRoot, tarballName))) {
      rmSync(path.join(packageRoot, tarballName));
    }
    if(scratchDir && existsSync(scratchDir)) {
      rmSync(scratchDir, { recursive: true, force: true });
    }
  }
}
