// @vitest-environment node
// Writes and reads real files, so this spec runs in plain Node rather than jsdom.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fixDistDeclarations } from '../../scripts/fix-declaration-extensions.js';

let dist: string;

/** Writes a file below the scratch `dist` folder, creating its folders. */
function write(relative: string, content: string): void {
  const target = path.join(dist, relative);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content, 'utf-8');
}

const read = (relative: string): string => readFileSync(path.join(dist, relative), 'utf-8');

beforeEach(() => {
  dist = mkdtempSync(path.join(tmpdir(), 'svelte-dts-'));
});

afterEach(() => {
  rmSync(dist, { recursive: true, force: true });
});

describe('fixDistDeclarations', () => {
  it('adds .js to a relative specifier that names an emitted declaration', () => {
    write('components/Grid/grid-context.d.ts', 'export {};\n');
    write('components/Grid/grid-callbacks.d.ts', "import type { IGridContext } from './grid-context';\n");
    fixDistDeclarations(dist);
    expect(read('components/Grid/grid-callbacks.d.ts')).toBe("import type { IGridContext } from './grid-context.js';\n");
  });

  it('adds .js after .svelte for a component declaration', () => {
    write('components/Grid/GridLayout.svelte.d.ts', 'export {};\n');
    write('index.d.ts', "export { default as GridLayout } from './components/Grid/GridLayout.svelte';\n");
    fixDistDeclarations(dist);
    expect(read('index.d.ts')).toBe("export { default as GridLayout } from './components/Grid/GridLayout.svelte.js';\n");
  });

  it('keeps a type-only specifier on an interface file working', () => {
    write('components/Grid/grid-item-props.interface.d.ts', 'export {};\n');
    write('components/Grid/GridItem.svelte.d.ts', "import type { IGridItemProps } from './grid-item-props.interface';\n");
    fixDistDeclarations(dist);
    expect(read('components/Grid/GridItem.svelte.d.ts')).toContain("'./grid-item-props.interface.js'");
  });

  it('leaves a bare package specifier alone', () => {
    const content = "import type { TLayout } from 'keystone-dashboard-layout-core';\n";
    write('index.d.ts', content);
    fixDistDeclarations(dist);
    expect(read('index.d.ts')).toBe(content);
  });

  it('leaves a specifier that matches no emitted file alone', () => {
    const content = "import type { X } from './missing';\n";
    write('index.d.ts', content);
    fixDistDeclarations(dist);
    expect(read('index.d.ts')).toBe(content);
  });

  it('leaves a specifier that already has an extension alone', () => {
    write('a.d.ts', 'export {};\n');
    const content = "export * from './a.js';\n";
    write('index.d.ts', content);
    fixDistDeclarations(dist);
    expect(read('index.d.ts')).toBe(content);
  });

  it('does not touch runtime JavaScript files', () => {
    write('a.d.ts', 'export {};\n');
    const content = "export { default as GridLayout } from './a';\n";
    write('index.js', content);
    fixDistDeclarations(dist);
    expect(read('index.js')).toBe(content);
  });

  it('is a no-op on an empty folder and safe to run twice', () => {
    expect(() => fixDistDeclarations(dist)).not.toThrow();
    write('a.d.ts', 'export {};\n');
    write('index.d.ts', "export * from './a';\n");
    fixDistDeclarations(dist);
    fixDistDeclarations(dist);
    expect(read('index.d.ts')).toBe("export * from './a.js';\n");
  });
});
