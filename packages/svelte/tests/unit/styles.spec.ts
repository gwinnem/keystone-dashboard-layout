// @vitest-environment node
// Sass compiles files from disk, so this spec runs in plain Node: jsdom replaces `URL` and other globals the compiler relies on.
import { describe, expect, it } from 'vitest';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile, compileString } from 'sass';

/** The folder of this file (`packages/svelte/tests/unit/`). */
const here = import.meta.dirname ?? dirname(fileURLToPath(import.meta.url));

/** Absolute path of a file relative to the repo root. */
const fromRoot = (relative: string): string => resolve(here, '../../../..', relative);

/** Collapses whitespace so two compilations are compared by content, not by formatting. */
const squash = (css: string): string => css.replace(/\s+/g, ' ').trim();

/** The mixins `styles/_kdl-shared.scss` shares between the packages. */
const SHARED_MIXINS = [
  'visually-hidden',
  'grid-layout-active-drag',
  'grid-item-states',
  'grid-item-header-body',
  'grid-item-auto-height-wrapper',
  'resize-hints',
  'rtl-anchor',
  'placeholder',
  'guides',
] as const;

/** Compiles one shared mixin on its own. */
function compileMixin(name: string): string {
  return squash(compileString(`@use 'kdl-shared' as kdl; @include kdl.${name};`, { loadPaths: [fromRoot('styles')] }).css);
}

const svelteCss = squash(compile(fromRoot('packages/svelte/styles/index.scss'), { loadPaths: [fromRoot('styles')] }).css);
const reactCss = squash(compile(fromRoot('packages/react/src/styles/index.scss'), { loadPaths: [fromRoot('styles')] }).css);

describe('styles: shared blocks match the React package', () => {
  it.each(SHARED_MIXINS)('compiles %s to the same CSS in both packages', name => {
    const block = compileMixin(name);
    expect(block.length).toBeGreaterThan(0);
    expect(svelteCss).toContain(block);
    expect(reactCss).toContain(block);
  });
});

describe('styles: Svelte-specific rules', () => {
  it('styles the root and the item under the shared kdl- prefix', () => {
    expect(svelteCss).toContain('.kdl-grid-layout {');
    expect(svelteCss).toContain('.kdl-grid-item {');
  });

  it('reads the React-style transition custom properties', () => {
    expect(svelteCss).toContain('--kdl-transition-duration');
    expect(svelteCss).toContain('--kdl-transition-timing');
  });

  it('switches the item transitions off while the grid is settling', () => {
    expect(svelteCss).toContain('.kdl-grid-layout[data-kdl-settling] > .kdl-grid-item { transition: none; }');
  });

  it('never lets the placeholder intercept pointer events', () => {
    expect(svelteCss).toMatch(/\.kdl-grid-placeholder,\s*\.kdl-grid-placeholder-wrapper \{[^}]*pointer-events: none;/);
  });

  it('draws the resize-handle glyphs only for items that show them', () => {
    expect(svelteCss).toContain('.kdl-grid-item--show-resize-handles .kdl-resize-hint::after {');
    expect(svelteCss).not.toMatch(/(^|\})\s*\.kdl-resize-hint::after/);
  });

  it('draws a glyph for each of the eight handles in the handle colour', () => {
    for(const handle of ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']) {
      expect(svelteCss).toContain(`.kdl-grid-item--show-resize-handles .kdl-resize-hint--${handle}::after`);
    }
    expect(svelteCss).toContain('var(--kdl-resize-handle-color');
  });

  it('never lets the guides intercept pointer events', () => {
    expect(svelteCss).toMatch(/\.kdl-grid-alignment-guide \{[^}]*pointer-events: none;/);
    expect(svelteCss).toMatch(/\.kdl-grid-spacing-indicator \{[^}]*pointer-events: none;/);
  });

  it('styles the maximized item and the maximize button', () => {
    expect(svelteCss).toContain('.kdl-grid-item--maximized {');
    expect(svelteCss).toContain('.kdl-btn-maximize {');
    expect(svelteCss).toContain('.kdl-grid-item--maximized .kdl-btn-maximize::before {');
  });

  it('uses no scoped (hashed) class names', () => {
    expect(svelteCss).not.toMatch(/\.svelte-[a-z0-9]+/);
  });
});
