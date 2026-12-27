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

/**
 * The class names used in the selectors of a stylesheet. Only the text before each `{` is read, and at-rule preludes are skipped, so
 * values such as `0.5s` or a file name in `url()` cannot be mistaken for a class.
 */
function classSelectorNames(css: string): string[] {
  const preludes = [...css.matchAll(/([^{}]+)\{/g)].map(match => match[1]?.trim() ?? '').filter(prelude => prelude !== '' && !prelude.startsWith('@'));
  return preludes.flatMap(prelude => [...prelude.matchAll(/\.([A-Za-z_][\w-]*)/g)].map(match => match[1] ?? ''));
}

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

  it('raises a grid while one of its items is dragged, so the item paints above a grid it is dragged over', () => {
    expect(compileMixin('grid-layout-active-drag')).toMatch(/\.kdl-grid-layout--active-drag[^{]*\{[^}]*z-index: \d+/);
    expect(svelteCss).toContain(compileMixin('grid-layout-active-drag'));
  });

  it('styles the maximized item and the maximize button', () => {
    expect(svelteCss).toContain('.kdl-grid-item--maximized {');
    expect(svelteCss).toContain('.kdl-btn-maximize {');
    expect(svelteCss).toContain('.kdl-grid-item--maximized .kdl-btn-maximize::before {');
  });

  it('ships the standalone controls block from the shared styles', () => {
    const block = compileMixin('standalone-controls');
    expect(block.length).toBeGreaterThan(0);
    expect(svelteCss).toContain(block);
  });

  it('does not make the drag handle wrapper a positioning context, so the handle positions against the grid item', () => {
    const wrapper = /\.kdl-drag-element-text \{([^}]*)\}/.exec(compileMixin('standalone-controls'));
    expect(wrapper).not.toBeNull();
    expect(wrapper?.[1]).not.toContain('position');
    expect(compileMixin('standalone-controls')).toMatch(/\.kdl-draggable-handle \{[^}]*position: absolute;/);
  });

  it('renders the close button in the flow, without absolute positioning', () => {
    const button = /\.kdl-custom-close-button \{([^}]*)\}/.exec(compileMixin('standalone-controls'));
    expect(button).not.toBeNull();
    expect(button?.[1]).not.toContain('position');
    expect(button?.[1]).toContain('display: inline-flex');
  });

  it('draws a visible focus outline on a keyboard-focused item', () => {
    const rule = /\.kdl-grid-item:focus-visible \{([^}]*)\}/.exec(svelteCss);
    expect(rule).not.toBeNull();
    expect(rule?.[1]).toMatch(/outline: 2px solid/);
    expect(rule?.[1]).not.toMatch(/outline: (none|0)/);
  });

  it('anchors a mirrored item to the right edge of the container', () => {
    expect(svelteCss).toMatch(/\.kdl-grid-item--rtl \{[^}]*left: auto;[^}]*right: 0;/);
  });

  it('moves the maximize button to the leading (left) corner of a mirrored item', () => {
    expect(svelteCss).toMatch(/\.kdl-btn-maximize \{[^}]*right: 6px;/);
    expect(svelteCss).toMatch(/\.kdl-grid-item--rtl \.kdl-btn-maximize \{[^}]*left: 6px;[^}]*right: auto;/);
  });

  it('draws the grid lines from the pitch custom properties, as the React package does', () => {
    const rule = /\.kdl-grid-layout--grid-lines::before \{([^}]*)\}/.exec(svelteCss);
    expect(rule).not.toBeNull();
    expect(rule?.[1]).toContain('background-size: var(--kdl-grid-line-column-size, 1px) var(--kdl-grid-line-row-size, 1px)');
    expect(rule?.[1]).toContain('position: absolute');
    expect(reactCss).toContain(`.kdl-grid-layout--grid-lines::before {${rule?.[1]}}`);
  });

  it('uses no scoped (hashed) class names', () => {
    expect(svelteCss).not.toMatch(/\.svelte-[a-z0-9]+/);
  });

  it('prefixes every class selector with kdl-', () => {
    const classNames = classSelectorNames(svelteCss);
    expect(classNames.length).toBeGreaterThan(20);
    expect(classNames.filter(name => !name.startsWith('kdl-'))).toEqual([]);
  });

  it('reads class names from selectors only, not from at-rule preludes or values', () => {
    expect(classSelectorNames('@media (min-width: 5px) { .kdl-a, .other-b:hover { transition: all 0.5s; background: url(a.png); } }')).toEqual(['kdl-a', 'other-b']);
    expect(classSelectorNames('')).toEqual([]);
  });
});
