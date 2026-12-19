/**
 * Explicit-extension rewrite for the declaration (.d.ts) files that `vite-plugin-dts` emits.
 *
 * Why it exists: core, Vue and React all set `"type": "module"`, so TypeScript reads their `.d.ts` files as ES modules. Under
 * `moduleResolution: "node16"` or `"nodenext"` a relative import or re-export in an ES module must carry its runtime file
 * extension (`./helpers/utils.js`, never `./helpers/utils`). The declaration build preserves the extensionless specifiers from
 * `src/`, so a consumer on node16/nodenext saw every export fall back to `any` (with `skipLibCheck: true`) or got dozens of
 * TS2834/TS2307 errors (with `skipLibCheck: false`). Writing `.js` on each relative specifier keeps `bundler` resolution working
 * and fixes node16/nodenext: TypeScript maps `./x.js` onto `./x.d.ts`.
 *
 * The rewrite runs from the plugin's `afterBuild` hook, which receives every emitted file, so each specifier can be checked
 * against what was really emitted instead of guessed:
 *   - `./x` becomes `./x.js` when `x.d.ts` was emitted (this includes `./x.interfaces` and `./Foo.vue`, whose declarations are
 *     `x.interfaces.d.ts` and `Foo.vue.d.ts`);
 *   - `./dir` becomes `./dir/index.js` when `dir/index.d.ts` was emitted;
 *   - anything else (a bare package specifier, a specifier that already ends in `.js`/`.mjs`/`.cjs`/`.json`, a path that matches no
 *     emitted file) is left exactly as it was.
 *
 * Usage, in a package's vite config:
 *   dts({ ..., afterBuild: fixDeclarationExtensions })
 */
import { writeFileSync } from 'node:fs';
import { posix } from 'node:path';

/**
 * Matches the relative specifier in `from './x'`, `import './x'`, `import('./x')` and `export * from './x'`. Group 1 is the keyword
 * part, group 2 the opening quote, group 3 the specifier. Matches `./x`, `../x` and the bare directory forms `.` and `..`
 * (`import { T } from '..'` is how a component imports its parent folder's barrel).
 */
const RELATIVE_SPECIFIER_RE = /(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.{1,2}(?:\/[^'"\n]*)?)\2/g;

/** A specifier whose last segment is `.`, `..` or a trailing slash: it can only name a directory. */
const DIRECTORY_FORM_RE = /(?:^|\/)\.{0,2}\/?$/;

/** A specifier that already names a runtime file and must not be touched. */
const HAS_RUNTIME_EXTENSION_RE = /\.(?:[cm]?js|json)$/;

/**
 * Adds the explicit `.js` extension to every relative specifier in one declaration file.
 *
 * @param {string} content Text of the `.d.ts` file.
 * @param {string} filePath Absolute path of that file, with forward slashes (as `vite-plugin-dts` reports it).
 * @param {ReadonlySet<string>} emittedPaths Absolute paths, with forward slashes, of every file the build emitted.
 * @returns {string} The content with extensions added; identical to `content` when nothing needed changing.
 */
export function addDeclarationExtensions(content, filePath, emittedPaths) {
  const directory = posix.dirname(filePath);
  return content.replace(RELATIVE_SPECIFIER_RE, (match, lead, quote, specifier) => {
    if (HAS_RUNTIME_EXTENSION_RE.test(specifier)) {
      return match;
    }
    // `./dir/`, `.`, `..` and `../..` can only mean a directory, so a sibling `dir.d.ts` must not satisfy them. `posix.join` keeps a
    // trailing slash, which is dropped here so that `${target}/index.d.ts` does not become `dir//index.d.ts`.
    const isDirectoryForm = DIRECTORY_FORM_RE.test(specifier);
    const target = posix.join(directory, specifier).replace(/\/$/, '');
    if (!isDirectoryForm && emittedPaths.has(`${target}.d.ts`)) {
      return `${lead}${quote}${specifier}.js${quote}`;
    }
    if (emittedPaths.has(`${target}/index.d.ts`)) {
      return `${lead}${quote}${specifier.replace(/\/$/, '')}/index.js${quote}`;
    }
    return match;
  });
}

/**
 * `vite-plugin-dts` `afterBuild` hook: rewrites, on disk, every emitted `.d.ts` whose relative specifiers lack an extension.
 * Source maps and other emitted files are left alone.
 *
 * @param {ReadonlyMap<string, string>} emittedFiles Emitted file path (forward slashes) to its content, as the plugin passes it.
 * @returns {void}
 */
export function fixDeclarationExtensions(emittedFiles) {
  const emittedPaths = new Set(emittedFiles.keys());
  for(const [filePath, content] of emittedFiles) {
    if(!filePath.endsWith('.d.ts')) {
      continue;
    }
    const fixed = addDeclarationExtensions(content, filePath, emittedPaths);
    if(fixed !== content) {
      writeFileSync(filePath, fixed, 'utf-8');
    }
  }
}
