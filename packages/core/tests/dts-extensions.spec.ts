import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { checkDeclarations } from '../../../scripts/check-declarations.mjs';
import { addDeclarationExtensions, fixDeclarationExtensions } from '../../../scripts/dts-extensions.mjs';

/**
 * Regression tests for GitHub issue #10: the published `.d.ts` files of the `"type": "module"` packages used extensionless relative
 * specifiers, which `moduleResolution: node16`/`nodenext` rejects. `scripts/dts-extensions.mjs` rewrites them at build time and
 * `scripts/check-declarations.mjs` fails the pack-and-install smoke test if one slips through.
 */

/** Temp directories created by a test, removed after it. */
const tempDirs: string[] = [];

/**
 * Creates a scratch directory that is removed after the current test.
 * @returns Absolute path of the directory.
 */
function makeTempDir(): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'dts-extensions-spec-'));
  tempDirs.push(dir);
  return dir;
}

/**
 * Writes a file under `root`, creating the folders on the way.
 * @param root Base directory.
 * @param relativePath Path of the file below `root`, with forward slashes.
 * @param content File content.
 * @returns Absolute path of the written file.
 */
function writeFixture(root: string, relativePath: string, content: string): string {
  const full = path.join(root, ...relativePath.split('/'));
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, content, 'utf-8');
  return full;
}

/**
 * Converts a native path to the forward-slash form `vite-plugin-dts` reports.
 * @param nativePath Path with the platform separator.
 * @returns The same path with forward slashes.
 */
function toForwardSlashes(nativePath: string): string {
  return nativePath.split(path.sep).join('/');
}

afterEach(() => {
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop() as string, { recursive: true, force: true });
  }
});

describe('addDeclarationExtensions', () => {
  const FILE = '/pkg/dist/types/index.d.ts';

  /**
   * Builds the set of emitted paths for a list of files below `/pkg/dist/types`.
   * @param names File names relative to `/pkg/dist/types`.
   * @returns Set of absolute, forward-slash paths.
   */
  const emitted = (...names: string[]): Set<string> => new Set(names.map(name => `/pkg/dist/types/${name}`));

  it('adds .js to a re-export of a file that was emitted', () => {
    const out = addDeclarationExtensions(`export { a } from './helpers/utils';`, FILE, emitted('helpers/utils.d.ts'));
    expect(out).toBe(`export { a } from './helpers/utils.js';`);
  });

  it('handles export type, import type, export * and side-effect imports', () => {
    const content = [
      `export type { T } from './types';`,
      `import type { U } from './u';`,
      `export * from './all';`,
      `import './side-effect';`,
    ].join('\n');
    const out = addDeclarationExtensions(content, FILE, emitted('types.d.ts', 'u.d.ts', 'all.d.ts', 'side-effect.d.ts'));
    expect(out).toBe(
      [`export type { T } from './types.js';`, `import type { U } from './u.js';`, `export * from './all.js';`, `import './side-effect.js';`].join('\n'),
    );
  });

  it('rewrites inline import() types', () => {
    const out = addDeclarationExtensions(`declare const x: import('./a').A;`, FILE, emitted('a.d.ts'));
    expect(out).toBe(`declare const x: import('./a.js').A;`);
  });

  it('keeps the quote style it found', () => {
    const out = addDeclarationExtensions(`export { a } from "./a";\nexport { b } from './b';`, FILE, emitted('a.d.ts', 'b.d.ts'));
    expect(out).toBe(`export { a } from "./a.js";\nexport { b } from './b.js';`);
  });

  it('keeps a dotted file name whole, such as .interfaces (the TS2307 cases in the issue)', () => {
    const out = addDeclarationExtensions(
      `export type { IBreakpoints } from './breakpoints.interfaces';\nexport type { A } from './aria-labels.interface';`,
      FILE,
      emitted('breakpoints.interfaces.d.ts', 'aria-labels.interface.d.ts'),
    );
    expect(out).toBe(
      `export type { IBreakpoints } from './breakpoints.interfaces.js';\nexport type { A } from './aria-labels.interface.js';`,
    );
  });

  it('maps a single-file component specifier onto its emitted .vue.d.ts', () => {
    const out = addDeclarationExtensions(`export { default as Grid } from './Grid.vue';`, FILE, emitted('Grid.vue.d.ts'));
    expect(out).toBe(`export { default as Grid } from './Grid.vue.js';`);
  });

  it('points a directory specifier at its index file', () => {
    const out = addDeclarationExtensions(`export * from './components';\nexport * from './hooks/';`, FILE, emitted('components/index.d.ts', 'hooks/index.d.ts'));
    expect(out).toBe(`export * from './components/index.js';\nexport * from './hooks/index.js';`);
  });

  it('does not let a sibling file satisfy a trailing-slash directory specifier', () => {
    const content = `export * from './x/';`;
    expect(addDeclarationExtensions(content, FILE, emitted('x.d.ts'))).toBe(content);
    expect(addDeclarationExtensions(content, FILE, emitted('x.d.ts', 'x/index.d.ts'))).toBe(`export * from './x/index.js';`);
  });

  it('rewrites a bare parent-directory import, as in a component importing its parent barrel (the Vue GridLayout.vue.d.ts case)', () => {
    const file = '/pkg/dist/types/components/Grid/GridLayout.vue.d.ts';
    const out = addDeclarationExtensions(`import { TLayout } from '..';`, file, new Set(['/pkg/dist/types/components/index.d.ts']));
    expect(out).toBe(`import { TLayout } from '../index.js';`);
  });

  it('rewrites the bare current-directory and multi-level parent forms', () => {
    const file = '/pkg/dist/types/a/b/file.d.ts';
    const files = new Set(['/pkg/dist/types/a/b/index.d.ts', '/pkg/dist/types/index.d.ts']);
    expect(addDeclarationExtensions(`export * from '.';`, file, files)).toBe(`export * from './index.js';`);
    expect(addDeclarationExtensions(`export * from '../..';`, file, files)).toBe(`export * from '../../index.js';`);
  });

  it('leaves a bare directory specifier alone when the directory has no emitted index', () => {
    const content = `import { T } from '..';`;
    expect(addDeclarationExtensions(content, '/pkg/dist/types/a/file.d.ts', new Set(['/pkg/dist/types/other.d.ts']))).toBe(content);
  });

  it('does not let a sibling file named like the parent folder satisfy a bare directory specifier', () => {
    // `..` from /pkg/dist/types/a is /pkg/dist/types, so a stray /pkg/dist/types.d.ts must not be picked up.
    const content = `import { T } from '..';`;
    expect(addDeclarationExtensions(content, '/pkg/dist/types/a/file.d.ts', new Set(['/pkg/dist/types.d.ts']))).toBe(content);
  });

  it('does not mistake a dotted file name for a directory form', () => {
    const out = addDeclarationExtensions(`export * from './a.b';`, FILE, emitted('a.b.d.ts'));
    expect(out).toBe(`export * from './a.b.js';`);
  });

  it('prefers a file over a directory of the same name, as TypeScript does', () => {
    const out = addDeclarationExtensions(`export * from './x';`, FILE, emitted('x.d.ts', 'x/index.d.ts'));
    expect(out).toBe(`export * from './x.js';`);
  });

  it('resolves parent-relative specifiers against the importing file', () => {
    const out = addDeclarationExtensions(`export { c } from '../c';\nexport { d } from '../../d';`, '/pkg/dist/types/a/b/file.d.ts', new Set(['/pkg/dist/types/a/c.d.ts', '/pkg/dist/types/d.d.ts']));
    expect(out).toBe(`export { c } from '../c.js';\nexport { d } from '../../d.js';`);
  });

  it('leaves specifiers that already name a runtime file alone', () => {
    const content = [`export { a } from './a.js';`, `export { b } from './b.mjs';`, `export { c } from './c.cjs';`, `import data from './data.json';`].join('\n');
    expect(addDeclarationExtensions(content, FILE, emitted('a.d.ts', 'b.d.ts', 'c.d.ts', 'data.d.ts'))).toBe(content);
  });

  it('leaves bare package specifiers alone', () => {
    const content = `import type { TLayout } from 'keystone-dashboard-layout-core';\nimport type { X } from 'keystone-dashboard-layout-core/types/layout-definition';\nimport { ref } from 'vue';`;
    expect(addDeclarationExtensions(content, FILE, emitted('keystone-dashboard-layout-core.d.ts'))).toBe(content);
  });

  it('leaves a relative specifier alone when no emitted file matches it', () => {
    const content = `export { gone } from './not-emitted';`;
    expect(addDeclarationExtensions(content, FILE, emitted('other.d.ts'))).toBe(content);
  });

  it('returns content without any specifier unchanged', () => {
    const content = `export declare const answer = 42;\n`;
    expect(addDeclarationExtensions(content, FILE, emitted())).toBe(content);
  });

  it('is idempotent: a second pass changes nothing', () => {
    const files = emitted('a.d.ts', 'dir/index.d.ts');
    const once = addDeclarationExtensions(`export * from './a';\nexport * from './dir';`, FILE, files);
    expect(addDeclarationExtensions(once, FILE, files)).toBe(once);
  });

  it('rewrites every specifier in a file, not just the first', () => {
    const files = emitted('a.d.ts', 'b.d.ts', 'c.d.ts');
    const out = addDeclarationExtensions(`export { a } from './a';\nexport { b } from './b';\nexport { c } from './c';`, FILE, files);
    expect(out.match(/\.js'/g)).toHaveLength(3);
  });
});

describe('fixDeclarationExtensions', () => {
  it('rewrites the emitted .d.ts files on disk and leaves other files alone', () => {
    const root = makeTempDir();
    const index = writeFixture(root, 'index.d.ts', `export { a } from './a';\nexport * from './dir';\n`);
    const a = writeFixture(root, 'a.d.ts', `export { b } from './dir/b';\n`);
    const b = writeFixture(root, 'dir/b.d.ts', `export declare const b = 1;\n`);
    const dirIndex = writeFixture(root, 'dir/index.d.ts', `export * from './b';\n`);
    const map = writeFixture(root, 'a.d.ts.map', `{"sources":["./a"]}`);

    const emittedFiles = new Map<string, string>(
      [index, a, b, dirIndex, map].map(file => [toForwardSlashes(file), readFileSync(file, 'utf-8')] as [string, string]),
    );
    fixDeclarationExtensions(emittedFiles);

    expect(readFileSync(index, 'utf-8')).toBe(`export { a } from './a.js';\nexport * from './dir/index.js';\n`);
    expect(readFileSync(a, 'utf-8')).toBe(`export { b } from './dir/b.js';\n`);
    expect(readFileSync(dirIndex, 'utf-8')).toBe(`export * from './b.js';\n`);
    expect(readFileSync(b, 'utf-8')).toBe(`export declare const b = 1;\n`);
    expect(readFileSync(map, 'utf-8')).toBe(`{"sources":["./a"]}`);
  });

  it('does nothing for an empty build', () => {
    expect(() => fixDeclarationExtensions(new Map())).not.toThrow();
  });
});

describe('checkDeclarations: explicit extensions in an ES-module package', () => {
  /**
   * Lays out an installed package with the given `package.json` and declaration files, and runs the guard on it.
   * @param packageJson Content of the package's `package.json`, or null for none.
   * @param files Declaration files, keyed by path relative to the package root.
   * @returns The problems the guard reported.
   */
  function run(packageJson: object | null, files: Record<string, string>): string[] {
    const scratch = makeTempDir();
    const installedRoot = path.join(scratch, 'node_modules', 'fixture-pkg');
    mkdirSync(installedRoot, { recursive: true });
    if (packageJson) {
      writeFixture(installedRoot, 'package.json', JSON.stringify(packageJson));
    }
    for (const [name, content] of Object.entries(files)) {
      writeFixture(installedRoot, name, content);
    }
    return checkDeclarations({ installedRoot, scratchDir: scratch });
  }

  const ESM = { name: 'fixture-pkg', type: 'module' };

  it('reports an extensionless relative specifier', () => {
    const problems = run(ESM, { 'index.d.ts': `export { a } from './a';\n`, 'a.d.ts': `export declare const a = 1;\n` });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('index.d.ts');
    expect(problems[0]).toContain('"./a"');
    expect(problems[0]).toContain('.js extension');
  });

  it('accepts the same specifier once it carries .js', () => {
    expect(run(ESM, { 'index.d.ts': `export { a } from './a.js';\n`, 'a.d.ts': `export declare const a = 1;\n` })).toEqual([]);
  });

  it('reports an extensionless inline import() type', () => {
    const problems = run(ESM, { 'index.d.ts': `export declare const x: import('./a').A;\n`, 'a.d.ts': `export interface A {}\n` });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('"./a"');
  });

  it('reports a dotted specifier such as .interfaces, the TS2307 case from the issue', () => {
    const problems = run(ESM, {
      'index.d.ts': `export type { I } from './breakpoints.interfaces';\n`,
      'breakpoints.interfaces.d.ts': `export interface I {}\n`,
    });
    expect(problems).toHaveLength(1);
    expect(run(ESM, { 'index.d.ts': `export type { I } from './breakpoints.interfaces.js';\n`, 'breakpoints.interfaces.d.ts': `export interface I {}\n` })).toEqual([]);
  });

  it('reports a bare directory specifier and accepts the explicit index.js form', () => {
    expect(run(ESM, { 'index.d.ts': `export * from './dir';\n`, 'dir/index.d.ts': `export declare const d = 1;\n` })).toHaveLength(1);
    expect(run(ESM, { 'index.d.ts': `export * from './dir/index.js';\n`, 'dir/index.d.ts': `export declare const d = 1;\n` })).toEqual([]);
  });

  it('reports a bare parent-directory import and accepts the explicit index.js form', () => {
    const files = { 'components/index.d.ts': `export type TLayout = string;\n` };
    expect(run(ESM, { ...files, 'components/Grid/GridLayout.vue.d.ts': `import { TLayout } from '..';\nexport declare const x: TLayout;\n` })).toHaveLength(1);
    expect(run(ESM, { ...files, 'components/Grid/GridLayout.vue.d.ts': `import { TLayout } from '../index.js';\nexport declare const x: TLayout;\n` })).toEqual([]);
  });

  it('reports every offending specifier, one problem each', () => {
    const problems = run(ESM, {
      'index.d.ts': `export { a } from './a';\nexport { b } from './b';\nexport { c } from './c.js';\n`,
      'a.d.ts': `export declare const a = 1;\n`,
      'b.d.ts': `export declare const b = 1;\n`,
      'c.d.ts': `export declare const c = 1;\n`,
    });
    expect(problems).toHaveLength(2);
  });

  it('does not apply to a package without "type": "module"', () => {
    expect(run({ name: 'fixture-pkg' }, { 'index.d.ts': `export { a } from './a';\n`, 'a.d.ts': `export declare const a = 1;\n` })).toEqual([]);
  });

  it('does not apply to a package whose "type" is commonjs', () => {
    expect(run({ name: 'fixture-pkg', type: 'commonjs' }, { 'index.d.ts': `export { a } from './a';\n`, 'a.d.ts': `export declare const a = 1;\n` })).toEqual([]);
  });

  it('does not apply when the package has no package.json at all', () => {
    expect(run(null, { 'index.d.ts': `export { a } from './a';\n`, 'a.d.ts': `export declare const a = 1;\n` })).toEqual([]);
  });

  it('does not apply the extension rule to a triple-slash reference path', () => {
    expect(run(ESM, { 'index.d.ts': `/// <reference path="./globals.d.ts" />\nexport declare const x = 1;\n`, 'globals.d.ts': `declare const g: number;\n` })).toEqual([]);
  });

  it('still reports a specifier that resolves to no file, without also reporting the extension', () => {
    const problems = run(ESM, { 'index.d.ts': `export { gone } from './missing';\n` });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('does not resolve to a file');
  });

  it('leaves bare package specifiers out of the extension rule', () => {
    expect(run(ESM, { 'index.d.ts': `import type { Ref } from 'vue';\nexport declare const r: Ref<number>;\n` })).toEqual([]);
  });
});
