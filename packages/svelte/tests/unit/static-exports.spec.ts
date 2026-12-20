// @vitest-environment node
// Tests the static export reader the shared pack-install check uses for the Svelte entry, which plain Node cannot import.
import { describe, expect, it } from 'vitest';
import { listStaticExports } from '../../../../scripts/check-package-install.mjs';

describe('listStaticExports', () => {
  it('reads names from a re-export list', () => {
    const source = "export { default as GridLayout } from './GridLayout.svelte';\nexport { useGridContext } from './grid-context.js';\n";
    expect([...listStaticExports(source)].sort()).toEqual(['GridLayout', 'useGridContext']);
  });

  it('uses the exported name of an `as` alias, not the local one', () => {
    expect([...listStaticExports("export { a as b, c } from './x.js';")].sort()).toEqual(['b', 'c']);
  });

  it('reads several names from one multi-line export list', () => {
    const source = 'export {\n  GRID_ITEM_CALLBACK_EVENTS,\n  GRID_LAYOUT_CALLBACK_EVENTS,\n} from "./grid-callbacks.js";\n';
    expect([...listStaticExports(source)].sort()).toEqual(['GRID_ITEM_CALLBACK_EVENTS', 'GRID_LAYOUT_CALLBACK_EVENTS']);
  });

  it('reads declared exports', () => {
    const source = 'export const A = 1;\nexport let B = 2;\nexport var C = 3;\nexport function D() {}\nexport class E {}\n';
    expect([...listStaticExports(source)].sort()).toEqual(['A', 'B', 'C', 'D', 'E']);
  });

  it('ignores a trailing comma and blank entries', () => {
    expect([...listStaticExports('export { a, , b, };')].sort()).toEqual(['a', 'b']);
  });

  it('does not follow `export *`', () => {
    expect(listStaticExports("export * from './x.js';").size).toBe(0);
  });

  it('returns an empty set for text with no exports', () => {
    expect(listStaticExports('const hidden = 1;').size).toBe(0);
    expect(listStaticExports('').size).toBe(0);
  });
});
