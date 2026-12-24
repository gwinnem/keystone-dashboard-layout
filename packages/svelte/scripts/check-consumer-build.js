#!/usr/bin/env node
/**
 * Consumer build check for the Svelte package, run after `pnpm build`. Where `check-package-install.js` proves the packed package
 * resolves, this proves a real app can BUILD with it, in the two ways Svelte apps are built:
 *
 *   - `vite`: a plain Vite + Svelte app (no framework on top) that mounts a grid and imports `style.css`.
 *   - `sveltekit`: a SvelteKit app with a prerendered page holding a grid, so the package is rendered on the server at build time;
 *     the built page is then served locally and loaded in Chromium (the browser the e2e suite installs) to prove it hydrates.
 *
 * Both install the packed tarballs (this package and this repo's own core) into a scratch directory with no shared node_modules,
 * exactly as a consumer on npm would, then run the app's own `vite build` and inspect the output. Nothing here publishes anything.
 *
 * Usage: node scripts/check-consumer-build.js <vite|sveltekit>
 */
import { execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { packLocalCore } from '../../../scripts/check-declarations.mjs';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(path.join(packageRoot, 'package.json'), 'utf-8'));

/** The layout both apps render: two items, so the output proves more than one cell was placed. */
const LAYOUT_SOURCE = "[{ i: 'a', x: 0, y: 0, w: 2, h: 2 }, { i: 'b', x: 2, y: 0, w: 2, h: 2 }]";

/**
 * The page both apps render, as a Svelte component. The package is imported by its published name, so the build goes through its
 * `exports` map and its `svelte` condition, the way a consumer's does.
 */
const PAGE_COMPONENT = `<script>
  import { GridItem, GridLayout } from '${pkg.name}';
  import '${pkg.name}/style.css';

  let layout = $state(${LAYOUT_SOURCE});
</script>

<GridLayout bind:layout>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(l)}<span>content {l.i}</span>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
`;

/**
 * Prints a progress line.
 * @param {string} message Text to print.
 * @returns {void}
 */
function log(message) {
  console.log(`[consumer-build] ${message}`);
}

/**
 * Prints a failure and exits non-zero.
 * @param {string} message What went wrong.
 * @returns {never}
 */
function fail(message) {
  console.error(`[consumer-build] FAILED: ${message}`);
  process.exit(1);
}

/**
 * Writes a file into the scratch app, creating its folder.
 * @param {string} root The app root.
 * @param {string} relative The file path inside the app.
 * @param {string} content The file text.
 * @returns {void}
 */
function put(root, relative, content) {
  const target = path.join(root, relative);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content);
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
 * Writes the files of a plain Vite + Svelte app.
 * @param {string} root The app root.
 * @returns {string[]} The extra packages the app needs next to the tarballs.
 */
function writeViteApp(root) {
  put(root, 'index.html', '<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8" /><title>vite consumer</title></head>\n<body><div id="app"></div><script type="module" src="/src/main.js"></script></body>\n</html>\n');
  put(root, 'vite.config.js', "import { defineConfig } from 'vite';\nimport { svelte } from '@sveltejs/vite-plugin-svelte';\n\nexport default defineConfig({ plugins: [svelte()] });\n");
  put(root, 'svelte.config.js', 'export default {};\n');
  put(root, 'src/main.js', "import { mount } from 'svelte';\nimport Page from './Page.svelte';\n\nmount(Page, { target: document.getElementById('app') });\n");
  put(root, 'src/Page.svelte', PAGE_COMPONENT);
  return ['svelte@^5', 'vite', '@sveltejs/vite-plugin-svelte'];
}

/**
 * Writes the files of a SvelteKit app that prerenders its one page.
 * @param {string} root The app root.
 * @returns {string[]} The extra packages the app needs next to the tarballs.
 */
function writeSvelteKitApp(root) {
  // SvelteKit 3 reads no `svelte.config.js`: its options are passed to the `sveltekit()` plugin, `kit.*` options at the top level.
  put(root, 'vite.config.js', "import adapter from '@sveltejs/adapter-static';\nimport { sveltekit } from '@sveltejs/kit/vite';\nimport { defineConfig } from 'vite';\n\nexport default defineConfig({ plugins: [sveltekit({ adapter: adapter() })] });\n");
  put(root, 'src/app.html', '<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8" />%sveltekit.head%</head>\n<body><div style="display: contents">%sveltekit.body%</div></body>\n</html>\n');
  put(root, 'src/routes/+layout.js', 'export const prerender = true;\n');
  put(root, 'src/routes/+page.svelte', PAGE_COMPONENT);
  return ['svelte@^5', '@sveltejs/kit@^3', '@sveltejs/adapter-static', '@sveltejs/vite-plugin-svelte', 'vite'];
}

/**
 * Checks the output of the plain Vite build: the grid code and the package stylesheet are in the bundle.
 * @param {string} root The app root.
 * @returns {void}
 */
function checkViteOutput(root) {
  const files = walk(path.join(root, 'dist'));
  const script = files.filter(file => file.endsWith('.js')).map(file => readFileSync(file, 'utf-8')).join('\n');
  const style = files.filter(file => file.endsWith('.css')).map(file => readFileSync(file, 'utf-8')).join('\n');
  if(!script.includes('kdl-grid-layout')) {
    fail('The Vite bundle does not contain the grid component.');
  }
  if(!style.includes('.kdl-grid-item') || !style.includes('.kdl-grid-layout')) {
    fail('The Vite bundle does not contain the package stylesheet (style.css).');
  }
  log('  OK: the bundle holds the grid component and the package stylesheet');
}

/**
 * Checks the output of the SvelteKit build: the prerendered page already holds the grid, placed, with the client entry to hydrate it.
 * @param {string} root The app root.
 * @returns {void}
 */
function checkSvelteKitOutput(root) {
  const pagePath = path.join(root, 'build', 'index.html');
  if(!existsSync(pagePath)) {
    fail('SvelteKit did not prerender build/index.html.');
  }
  const html = readFileSync(pagePath, 'utf-8');
  const required = ['kdl-grid-layout', 'data-grid-item-id="a"', 'data-grid-item-id="b"', 'data-kdl-settling', 'content a', 'role="group"'];
  const absent = required.filter(text => !html.includes(text));
  if(absent.length > 0) {
    fail(`The prerendered page lacks: ${absent.join(', ')}`);
  }
  if(!/(translate3d|left:)/.test(html)) {
    fail('The prerendered items are not positioned, so the first paint would be unplaced.');
  }
  if(!html.includes('_app/immutable')) {
    fail('The prerendered page has no client entry to hydrate it.');
  }
  const style = walk(path.join(root, 'build', '_app')).filter(file => file.endsWith('.css')).map(file => readFileSync(file, 'utf-8')).join('\n');
  if(!style.includes('.kdl-grid-item')) {
    fail('The SvelteKit build does not contain the package stylesheet (style.css).');
  }
  log('  OK: the page is prerendered with placed items, hydration entry and package stylesheet');
}

/** The content types the static server answers with; anything else is sent as plain bytes. */
const CONTENT_TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };

/**
 * Serves a folder over HTTP on a free local port, the way a static host would: `/` is `index.html`, everything else is the file at
 * that path, and an unknown path is a 404.
 * @param {string} folder The folder to serve.
 * @returns {Promise<{ url: string, close: () => Promise<void> }>} The server's address and a function that stops it.
 */
function serveFolder(folder) {
  const server = createServer((request, response) => {
    const requested = decodeURIComponent((request.url ?? '/').split('?')[0]);
    const file = path.join(folder, requested === '/' ? 'index.html' : requested);
    if(!file.startsWith(folder) || !existsSync(file)) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'content-type': CONTENT_TYPES[path.extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
  });
  return new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => {
      resolve({ url: `http://127.0.0.1:${server.address().port}/`, close: () => new Promise(done => server.close(() => done())) });
    });
  });
}

/**
 * Loads the prerendered SvelteKit page in Chromium and proves it hydrates: the client code runs without a console error, a page error
 * or a hydration-mismatch warning, both items are still there, and the grid has ended its settling state, which only the client
 * does once it has measured the grid.
 * @param {string} root The app root.
 * @returns {Promise<void>}
 */
async function checkSvelteKitHydration(root) {
  const server = await serveFolder(path.join(root, 'build'));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    /** @type {string[]} */
    const problems = [];
    page.on('console', message => {
      if(message.type() === 'error' || (message.type() === 'warning' && /hydrat/i.test(message.text()))) {
        problems.push(`console ${message.type()}: ${message.text()}`);
      }
    });
    page.on('pageerror', error => problems.push(`page error: ${error.message}`));
    await page.goto(server.url, { waitUntil: 'networkidle' });
    const grid = page.locator('.kdl-grid-layout');
    if(await grid.count() !== 1) {
      fail('The page does not hold exactly one grid.');
    }
    try {
      await page.waitForFunction(() => document.querySelector('.kdl-grid-layout')?.hasAttribute('data-kdl-settling') === false, undefined, { timeout: 15000 });
    } catch {
      fail('The grid never left its settling state, so the client did not hydrate it.');
    }
    const ids = await page.locator('[data-grid-item-id]').evaluateAll(elements => elements.map(element => element.getAttribute('data-grid-item-id')));
    if(ids.join(',') !== 'a,b') {
      fail(`After hydration the grid holds the items [${ids.join(',')}], expected [a,b].`);
    }
    if(problems.length > 0) {
      fail(`Hydration reported problems:\n${problems.join('\n')}`);
    }
    log('  OK: the page hydrates in Chromium with no console or page errors, and the grid has settled');
  } finally {
    await browser.close();
    await server.close();
  }
}

/**
 * Packs the package and core, installs them into a scratch app, builds it and inspects the output.
 * @param {'vite' | 'sveltekit'} kind Which kind of app to build.
 * @returns {Promise<void>}
 */
async function main(kind) {
  if(kind !== 'vite' && kind !== 'sveltekit') {
    fail('Usage: node scripts/check-consumer-build.js <vite|sveltekit>');
  }
  if(!existsSync(path.join(packageRoot, 'dist'))) {
    fail('Expected build output not found at dist/. Run `pnpm build` first.');
  }
  let scratchDir;
  const tarballName = `${pkg.name.replace(/^@/, '').replace(/\//g, '-')}-${pkg.version}.tgz`;
  try {
    log('Packing tarball...');
    execSync('pnpm pack', { cwd: packageRoot });
    // The temp folder's real (long) name, not the 8.3 short name Windows may report (`C:\Users\GEIRR~1.WIN`): SvelteKit relates file paths
    // to each other, and a short and a long spelling of the same folder make it look for files outside the app.
    scratchDir = mkdtempSync(path.join(realpathSync.native(tmpdir()), `consumer-build-${kind}-`));
    log(`Building a ${kind} app in ${scratchDir}`);
    const scratchTarball = path.join(scratchDir, tarballName);
    copyFileSync(path.join(packageRoot, tarballName), scratchTarball);
    const coreTarball = packLocalCore({ packageRoot, scratchDir, log });
    const extra = kind === 'vite' ? writeViteApp(scratchDir) : writeSvelteKitApp(scratchDir);
    put(scratchDir, 'package.json', JSON.stringify({ name: `consumer-${kind}`, version: '0.0.0', private: true, type: 'module' }, null, 2));
    const specs = [JSON.stringify(coreTarball), JSON.stringify(scratchTarball), ...extra].join(' ');
    try {
      execSync(`npm install ${specs}`, { cwd: scratchDir, encoding: 'utf-8' });
    } catch(err) {
      fail(`npm install into the scratch app failed:\n${err.stdout || ''}\n${err.stderr || ''}`);
    }
    try {
      execSync('npx vite build', { cwd: scratchDir, encoding: 'utf-8' });
    } catch(err) {
      fail(`The consumer's own \`vite build\` failed:\n${err.stdout || ''}\n${err.stderr || ''}`);
    }
    if(kind === 'vite') {
      checkViteOutput(scratchDir);
    } else {
      checkSvelteKitOutput(scratchDir);
      await checkSvelteKitHydration(scratchDir);
    }
    log(`The ${kind} consumer builds with the packed package.`);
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

await main(process.argv[2]);
