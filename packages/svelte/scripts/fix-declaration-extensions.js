#!/usr/bin/env node
/**
 * Adds explicit `.js` extensions to the relative specifiers in the built `dist/**\/*.d.ts` files, run after `svelte-package`.
 *
 * Why: this package is `"type": "module"`, so under `moduleResolution: node16`/`nodenext` a relative import in a declaration file
 * must carry its runtime extension. `svelte-package` keeps the extensionless specifiers from `src/` (`./grid-context`,
 * `./GridLayout.svelte`), which the shared declaration check in `scripts/check-package-install.mjs` rejects (GitHub issue #10).
 * The rewrite itself is the one core, Vue and React already use (`scripts/dts-extensions.mjs`), so every specifier is checked
 * against the files that were really emitted. `./x` becomes `./x.js` for `x.d.ts`, and `./Foo.svelte` becomes `./Foo.svelte.js`
 * for `Foo.svelte.d.ts`.
 *
 * Usage: `node scripts/fix-declaration-extensions.js` from the package folder (the `build` script does this).
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fixDeclarationExtensions } from '../../../scripts/dts-extensions.mjs';

/**
 * Lists every file below a folder, as an absolute path with forward slashes (the form `fixDeclarationExtensions` expects).
 *
 * @param {string} directory The folder to walk.
 * @returns {string[]} Absolute file paths.
 */
function listFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? listFiles(fullPath) : [fullPath.split(path.sep).join('/')];
  });
}

/**
 * Rewrites, in place, every `.d.ts` file below `distDir` so its relative specifiers carry an explicit `.js` extension.
 *
 * @param {string} distDir Folder `svelte-package` wrote to.
 * @returns {void}
 */
export function fixDistDeclarations(distDir) {
  const emitted = new Map(
    listFiles(path.resolve(distDir)).map(filePath => [filePath, filePath.endsWith('.d.ts') ? readFileSync(filePath, 'utf-8') : '']),
  );
  fixDeclarationExtensions(emitted);
}

if(process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fixDistDeclarations(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist'));
}
