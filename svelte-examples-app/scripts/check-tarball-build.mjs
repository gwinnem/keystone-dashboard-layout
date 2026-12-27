#!/usr/bin/env node
/**
 * Tarball build check of the Svelte examples app. The app itself links the packages (`link:../packages/...`) so that development
 * sees every rebuild. This check proves the other thing a release needs: the same app installs the PACKED packages, as an app of
 * a consumer would from npm, and builds with them.
 *
 * What it does:
 *   1. Packs `keystone-dashboard-layout-svelte` and this repo's own core (`pnpm pack`, which turns `workspace:*` into a real version).
 *   2. Copies the app's sources into a scratch directory with no shared node_modules, and writes a `package.json` there that points
 *      at the two tarballs in place of the links.
 *   3. Installs with `npm` (a consumer on npm), runs the app's own `vite build`, and checks the output: the grid component and the
 *      package stylesheet are in the bundle, and every example listed in `src/examples.ts` is in it by title.
 *   4. Serves the build as a static host would, from `/svelte-examples/`, and opens every example in Chromium (the browser the e2e
 *      suite of the package installs): each must show a grid that has settled, and no example may log a console error or throw.
 *
 * Run it after the packages are built (`pnpm --filter keystone-dashboard-layout-core build` and
 * `pnpm --filter keystone-dashboard-layout-svelte build`). Nothing here publishes anything, and the app's own folder is not changed.
 *
 * Usage: node scripts/check-tarball-build.mjs
 */
import { execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { packLocalCore } from '../../scripts/check-declarations.mjs';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = path.resolve(appRoot, '..', 'packages', 'svelte');
const packageJson = JSON.parse(readFileSync(path.join(packageRoot, 'package.json'), 'utf-8'));
const appJson = JSON.parse(readFileSync(path.join(appRoot, 'package.json'), 'utf-8'));

/** The files and folders of the app that are copied to the scratch directory; everything else (node_modules, dist) is left out. */
const APP_FILES = ['index.html', 'svelte.config.js', 'tsconfig.json', 'vite.config.ts', 'src'];

/**
 * Prints a progress line.
 * @param {string} message Text to print.
 * @returns {void}
 */
function log(message) {
  console.log(`[examples-tarball-build] ${message}`);
}

/**
 * Prints a failure and exits non-zero.
 * @param {string} message What went wrong.
 * @returns {never}
 */
function fail(message) {
  console.error(`[examples-tarball-build] FAILED: ${message}`);
  process.exit(1);
}

/**
 * Lists every file under a folder.
 * @param {string} folder The folder to walk.
 * @returns {string[]} Absolute file paths.
 */
function walk(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(folder, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

/**
 * Reads the titles of the examples out of `src/examples.ts`.
 * @returns {string[]} One title per example.
 */
function exampleTitles() {
  const source = readFileSync(path.join(appRoot, 'src', 'examples.ts'), 'utf-8');
  return [...source.matchAll(/title:\s*'([^']+)'/g)].map(match => match[1]);
}

/**
 * Gives the range to install a dev dependency of the app with. `npm install name@^5.0.0` would pick the lowest version a range
 * allows and may break a peer dependency (the Vite plugin needs a newer Svelte than `^5.0.0` names), so the range is raised to the
 * version the app itself has installed, which is known to work. Without an install it keeps the declared range.
 * @param {string} name The package name.
 * @param {string} declared The range declared in the app's `package.json`.
 * @returns {string} A caret range starting at the installed version, or the declared range.
 */
function installedRange(name, declared) {
  const manifest = path.join(appRoot, 'node_modules', ...name.split('/'), 'package.json');
  return existsSync(manifest) ? `^${JSON.parse(readFileSync(manifest, 'utf-8')).version}` : declared;
}

/** The address the built app is served from, which is its `base` in `vite.config.ts`. */
const BASE_PATH = '/svelte-examples/';

/** The content types the static server answers with; anything else is sent as plain bytes. */
const CONTENT_TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };

/**
 * Serves a build folder over HTTP on a free local port, from `BASE_PATH`, the way a static host with the app uploaded there would.
 * @param {string} folder The `dist` folder to serve.
 * @returns {Promise<{ url: string, close: () => Promise<void> }>} The address of the app and a function that stops the server.
 */
function serveBuild(folder) {
  const server = createServer((request, response) => {
    const requested = decodeURIComponent((request.url ?? '/').split('?')[0]);
    const relative = requested.startsWith(BASE_PATH) ? requested.slice(BASE_PATH.length) : null;
    const file = relative === null ? null : path.join(folder, relative === '' ? 'index.html' : relative);
    if(file === null || !file.startsWith(folder) || !existsSync(file)) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'content-type': CONTENT_TYPES[path.extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
  });
  return new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => {
      resolve({ url: `http://127.0.0.1:${server.address().port}${BASE_PATH}`, close: () => new Promise(done => server.close(() => done())) });
    });
  });
}

/**
 * Reads the slugs of the examples out of `src/examples.ts`.
 * @returns {string[]} One slug per example.
 */
function exampleSlugs() {
  const source = readFileSync(path.join(appRoot, 'src', 'examples.ts'), 'utf-8');
  return [...source.matchAll(/slug:\s*'([^']+)'/g)].map(match => match[1]);
}

/**
 * Opens every example of the built app in Chromium. Each must render at least one grid that has left its settling state (so the
 * packed package ran in the browser), and none may log a console error or throw.
 * @param {string} distFolder The built app.
 * @returns {Promise<void>}
 */
async function checkExamplesInBrowser(distFolder) {
  // Playwright is a dev dependency of the Svelte package, not of this app; resolve it from there.
  const { chromium } = createRequire(path.join(packageRoot, 'package.json'))('@playwright/test');
  const slugs = exampleSlugs();
  const server = await serveBuild(distFolder);
  const browser = await chromium.launch();
  try {
    for(const slug of slugs) {
      const page = await browser.newPage();
      /** @type {string[]} */
      const problems = [];
      page.on('console', message => {
        if(message.type() === 'error') {
          problems.push(`console error: ${message.text()}`);
        }
      });
      page.on('pageerror', error => problems.push(`page error: ${error.message}`));
      await page.goto(`${server.url}#/${slug}`, { waitUntil: 'networkidle' });
      try {
        await page.waitForFunction(
          () => document.querySelector('.kdl-grid-layout') !== null && document.querySelector('.kdl-grid-layout[data-kdl-settling]') === null,
          undefined,
          { timeout: 15000 },
        );
      } catch {
        fail(`Example "${slug}" shows no settled grid.`);
      }
      if(problems.length > 0) {
        fail(`Example "${slug}" reported problems:\n${problems.join('\n')}`);
      }
      await page.close();
      log(`  OK: example "${slug}" renders a settled grid with no errors`);
    }
  } finally {
    await browser.close();
    await server.close();
  }
}

/**
 * Packs both packages, installs them into a scratch copy of the app, builds it and inspects the output.
 * @returns {Promise<void>}
 */
async function main() {
  if(!existsSync(path.join(packageRoot, 'dist'))) {
    fail('Expected build output not found at packages/svelte/dist. Run `pnpm --filter keystone-dashboard-layout-svelte build` first.');
  }
  const tarballName = `${packageJson.name}-${packageJson.version}.tgz`;
  let scratchDir;
  try {
    log('Packing tarball...');
    execSync('pnpm pack', { cwd: packageRoot });
    // The real (long) name of the temp folder, not the 8.3 short name Windows may report.
    scratchDir = mkdtempSync(path.join(realpathSync.native(tmpdir()), 'examples-tarball-build-'));
    log(`Building a copy of the app in ${scratchDir}`);
    const scratchTarball = path.join(scratchDir, tarballName);
    copyFileSync(path.join(packageRoot, tarballName), scratchTarball);
    const coreTarball = packLocalCore({ packageRoot, scratchDir, log });
    for(const file of APP_FILES) {
      cpSync(path.join(appRoot, file), path.join(scratchDir, file), { recursive: true });
    }
    mkdirSync(path.join(scratchDir, 'node_modules'), { recursive: true });
    writeFileSync(
      path.join(scratchDir, 'package.json'),
      JSON.stringify({ name: 'examples-tarball-build', version: '0.0.0', private: true, type: 'module' }, null, 2),
    );
    // The e2e runner and its accessibility scanner are not needed to build the app, so they are left out of the scratch install.
    const testOnly = new Set(['@playwright/test', '@axe-core/playwright']);
    const devPackages = Object.entries(appJson.devDependencies).filter(([name]) => !testOnly.has(name)).map(([name, range]) => `${name}@${installedRange(name, range)}`);
    const specs = [JSON.stringify(coreTarball), JSON.stringify(scratchTarball), ...devPackages].join(' ');
    try {
      execSync(`npm install ${specs}`, { cwd: scratchDir, encoding: 'utf-8' });
    } catch(err) {
      fail(`npm install into the scratch app failed:\n${err.stdout || ''}\n${err.stderr || ''}`);
    }
    try {
      execSync('npx vite build', { cwd: scratchDir, encoding: 'utf-8' });
    } catch(err) {
      fail(`The app's own \`vite build\` failed with the packed packages:\n${err.stdout || ''}\n${err.stderr || ''}`);
    }
    const files = walk(path.join(scratchDir, 'dist'));
    const script = files.filter(file => file.endsWith('.js')).map(file => readFileSync(file, 'utf-8')).join('\n');
    const style = files.filter(file => file.endsWith('.css')).map(file => readFileSync(file, 'utf-8')).join('\n');
    if(!script.includes('kdl-grid-layout')) {
      fail('The bundle does not contain the grid component.');
    }
    if(!style.includes('.kdl-grid-item') || !style.includes('.kdl-grid-layout')) {
      fail('The bundle does not contain the package stylesheet.');
    }
    const titles = exampleTitles();
    const absent = titles.filter(title => !script.includes(title));
    if(titles.length === 0 || absent.length > 0) {
      fail(`Examples missing from the bundle: ${titles.length === 0 ? 'none could be read from src/examples.ts' : absent.join(', ')}`);
    }
    log(`  OK: the bundle holds the grid component, the package stylesheet and all ${titles.length} examples`);
    await checkExamplesInBrowser(path.join(scratchDir, 'dist'));
    log('The examples app builds with the packed packages, and every example runs in the browser.');
  } catch(err) {
    fail(err.message || String(err));
  } finally {
    if(existsSync(path.join(packageRoot, tarballName))) {
      rmSync(path.join(packageRoot, tarballName));
    }
    if(scratchDir && existsSync(scratchDir)) {
      rmSync(scratchDir, { recursive: true, force: true });
    }
  }
}

await main();
