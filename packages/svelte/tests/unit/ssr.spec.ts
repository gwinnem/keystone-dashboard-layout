// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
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

  it('renders the same markup twice for the same input, so hydration has nothing to correct', () => {
    expect(render(TestGrid, { props: { layout } }).body).toBe(render(TestGrid, { props: { layout } }).body);
  });
});
