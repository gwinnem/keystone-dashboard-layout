/**
 * Unit tests for the grid lines overlay: sizes, root class and style, and rendering.
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import { calcColWidth } from 'keystone-dashboard-layout-core';
import type { TLayout } from 'keystone-dashboard-layout-core';
import { SEED_CONTAINER_WIDTH, buildRootClass, buildRootStyle, calcGridLineSizes } from '../../src/components/Grid/grid-layout-state';
import { styleOf } from '../style';
import TestGrid from '../fixtures/TestGrid.svelte';

const layoutOf = (): TLayout => [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }];
const root = (container: HTMLElement): HTMLElement => container.querySelector<HTMLElement>('.kdl-grid-layout') as HTMLElement;

describe('calcGridLineSizes', () => {
  it('is one column plus one margin across and one row plus one margin down', () => {
    const sizes = calcGridLineSizes(1210, 12, 150, [10, 10]);
    // (1210 - 13 * 10) / 12 = 90 per column, plus the 10px margin.
    expect(sizes).toEqual({ column: 100, row: 160 });
  });

  it('uses the horizontal margin for the columns and the vertical margin for the rows', () => {
    const sizes = calcGridLineSizes(1000, 4, 80, [20, 5]);
    expect(sizes.column).toBe(calcColWidth(1000, 20, 4) + 20);
    expect(sizes.row).toBe(85);
  });

  it('follows the column count in use', () => {
    expect(calcGridLineSizes(1210, 6, 150, [10, 10]).column).toBeGreaterThan(calcGridLineSizes(1210, 12, 150, [10, 10]).column);
  });

  it('gives a row pitch of just the margin for a zero row height', () => {
    expect(calcGridLineSizes(1000, 4, 0, [10, 7]).row).toBe(7);
  });
});

describe('buildRootClass: grid lines', () => {
  it('adds the grid-lines class only when asked', () => {
    expect(buildRootClass(undefined)).toBe('kdl-grid-layout');
    expect(buildRootClass(undefined, false)).toBe('kdl-grid-layout');
    expect(buildRootClass(undefined, true)).toBe('kdl-grid-layout kdl-grid-layout--grid-lines');
  });

  it('keeps the consumer class after the built-in ones', () => {
    expect(buildRootClass('mine', true)).toBe('kdl-grid-layout kdl-grid-layout--grid-lines mine');
  });
});

describe('buildRootStyle: grid lines', () => {
  it('leaves the grid-line properties out without sizes', () => {
    expect(buildRootStyle(true, 100, 200, 'ease')).not.toContain('--kdl-grid-line');
  });

  it('writes both grid-line properties, in pixels, after the transition ones', () => {
    expect(buildRootStyle(true, 100, 200, 'ease', { column: 110, row: 160 })).toBe(
      'height:100px;--kdl-transition-duration:200ms;--kdl-transition-timing:ease;--kdl-grid-line-column-size:110px;--kdl-grid-line-row-size:160px',
    );
  });

  it('writes the grid-line properties even when auto-size is off', () => {
    expect(buildRootStyle(false, 100, 200, 'ease', { column: 1, row: 2 })).toBe(
      '--kdl-transition-duration:200ms;--kdl-transition-timing:ease;--kdl-grid-line-column-size:1px;--kdl-grid-line-row-size:2px',
    );
  });
});

describe('GridLayout: showGridLines', () => {
  it('draws no grid lines by default', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    expect(root(container).classList.contains('kdl-grid-layout--grid-lines')).toBe(false);
    expect(styleOf(root(container))).not.toContain('--kdl-grid-line');
  });

  it('adds the class and the pitch properties when on', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), showGridLines: true, colNum: 4 } });
    const expected = calcGridLineSizes(SEED_CONTAINER_WIDTH, 4, 150, [10, 10]);
    expect(root(container).classList.contains('kdl-grid-layout--grid-lines')).toBe(true);
    expect(styleOf(root(container))).toContain(`--kdl-grid-line-column-size:${expected.column}px`);
    expect(styleOf(root(container))).toContain(`--kdl-grid-line-row-size:${expected.row}px`);
  });

  it('sizes the lines from rowHeight and margin', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), showGridLines: true, colNum: 4, rowHeight: 80, margin: [4, 6] } });
    const expected = calcGridLineSizes(SEED_CONTAINER_WIDTH, 4, 80, [4, 6]);
    expect(styleOf(root(container))).toContain(`--kdl-grid-line-column-size:${expected.column}px`);
    expect(styleOf(root(container))).toContain('--kdl-grid-line-row-size:86px');
  });

  it('turns the lines off again when the prop changes back', async () => {
    const { container, rerender } = render(TestGrid, { props: { layout: layoutOf(), showGridLines: true } });
    await rerender({ showGridLines: false });
    expect(root(container).classList.contains('kdl-grid-layout--grid-lines')).toBe(false);
    expect(styleOf(root(container))).not.toContain('--kdl-grid-line');
  });
});
