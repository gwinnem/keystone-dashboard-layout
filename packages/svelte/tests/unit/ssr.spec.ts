// @vitest-environment node
// Server-side rendering tests: the grid must render complete markup on the server without touching the DOM.
import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import type { TLayout } from 'keystone-dashboard-layout-core';
import TestGrid from '../fixtures/TestGrid.svelte';
import TestGridWithClose from '../fixtures/TestGridWithClose.svelte';

/**
 * Server-side rendering: the grid must render to markup without a browser (no `window`, `document` or `ResizeObserver`), place its
 * items from the seeded width so there is no flash of unplaced content, and leave transitions off until the client has measured.
 */

const layout = [
  { i: 'a', x: 0, y: 0, w: 2, h: 2 },
  { i: 'b', x: 4, y: 0, w: 3, h: 1 },
];

describe('server rendering', () => {
  it('runs without a browser environment', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the grid and every item to markup', () => {
    const { body } = render(TestGrid, { props: { layout } });
    expect(body).toContain('kdl-grid-layout');
    expect(body).toContain('data-grid-item-id="a"');
    expect(body).toContain('data-grid-item-id="b"');
    expect(body).toContain('content a');
  });

  it('places the items with a position, so the first paint is already laid out', () => {
    const { body } = render(TestGrid, { props: { layout } });
    // The style attribute is written before the id attribute; the position is a translate (or `left`/`top` without transforms).
    expect(body).toMatch(/<div[^>]*style="[^"]*(translate3d|left)[^"]*"[^>]*data-grid-item-id="a"/);
  });

  it('marks the grid as settling, so item transitions are off until the client has measured', () => {
    const { body } = render(TestGrid, { props: { layout } });
    expect(body).toContain('data-kdl-settling');
  });

  it('renders the item roles and focus order, so keyboard users get them before hydration', () => {
    const { body } = render(TestGrid, { props: { layout } });
    expect(body).toContain('role="group"');
    expect(body).toContain('tabindex="0"');
  });

  it('renders the grid-line class and pitch properties on the server when showGridLines is on', () => {
    const { body } = render(TestGrid, { props: { layout, showGridLines: true, colNum: 4 } });
    expect(body).toContain('kdl-grid-layout--grid-lines');
    expect(body).toContain('--kdl-grid-line-column-size:22.5px');
    expect(body).toContain('--kdl-grid-line-row-size:160px');
  });

  it('renders no grid lines by default', () => {
    const { body } = render(TestGrid, { props: { layout } });
    expect(body).not.toContain('kdl-grid-layout--grid-lines');
    expect(body).not.toContain('--kdl-grid-line');
  });

  it('renders an empty layout', () => {
    const { body } = render(TestGrid, { props: { layout: [] } });
    expect(body).toContain('kdl-grid-layout');
    expect(body).not.toContain('data-grid-item-id');
  });

  it('renders a mirrored grid with its direction class', () => {
    const { body } = render(TestGrid, { props: { layout, isMirrored: true } });
    expect(body).toContain('kdl-grid-item--rtl');
  });

  it('renders a close button inside a grid with the grid label', () => {
    const { body } = render(TestGridWithClose, { props: { layout, ariaLabels: { closeButton: 'Grid close' } } });
    expect(body).toContain('aria-label="Grid close"');
  });

  it('imports the package entry without touching window or localStorage', async () => {
    // There is no `window` here, so any access at import time would throw a ReferenceError.
    const library = await import('../../src/index');
    expect(typeof library.useLayoutStorage).toBe('function');
    expect(typeof library.useLayoutPresets).toBe('function');
  });

  it('does nothing, and does not throw, when storage is used without a browser', async () => {
    const { createLayoutStorage, useLayoutPresets } = await import('../../src/index');
    let current: TLayout = layout;
    const accessor = { get: () => current, set: (next: TLayout) => { current = next; } };
    const ops = createLayoutStorage('k', accessor);
    expect(ops.save()).toBe(false);
    expect(ops.load()).toBe(false);
    expect(ops.clear()).toBe(false);
    expect(ops.hasSaved()).toBe(false);
    expect(current).toBe(layout);
    const presets = useLayoutPresets('p', accessor);
    expect(presets.savePreset('x')).toBe(false);
    expect(presets.listPresets()).toEqual([]);
  });

  it('renders the same markup twice for the same input, so hydration has nothing to correct', () => {
    expect(render(TestGrid, { props: { layout } }).body).toBe(render(TestGrid, { props: { layout } }).body);
  });
});
