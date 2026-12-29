/** Moving and resizing a group of selected items: the starts that are captured, how the passengers follow the lead item, and which items stay out (static, fixed, limited). */
import { describe, expect, it } from 'vitest';
import type { TLayout } from 'keystone-dashboard-layout-core';
import { captureStartPositions, captureStartSizes, groupMovePassengers, groupResizePassengers } from '../../src/components/Grid/grid-group';

const layout = (): TLayout => [
  { i: 'a', x: 1, y: 1, w: 2, h: 2 },
  { i: 'b', x: 4, y: 2, w: 2, h: 1 },
  { i: 'c', x: 8, y: 0, w: 2, h: 2, minW: 2, maxW: 3, minH: 2, maxH: 3 },
  { i: 's', x: 0, y: 5, w: 1, h: 1, isStatic: true },
  { i: 'n', x: 6, y: 5, w: 1, h: 1, isDraggable: false, isResizable: false },
];
const limits = { colNum: 10 };

describe('captureStartPositions and captureStartSizes', () => {
  it('records each selected item', () => {
    expect(captureStartPositions(layout(), ['a', 'b'])).toEqual(new Map([['a', { x: 1, y: 1 }], ['b', { x: 4, y: 2 }]]));
    expect(captureStartSizes(layout(), ['a', 'b'])).toEqual(new Map([['a', { w: 2, h: 2 }], ['b', { w: 2, h: 1 }]]));
  });

  it('falls back for an id that is not in the layout', () => {
    expect(captureStartPositions(layout(), ['zz']).get('zz')).toEqual({ x: 0, y: 0 });
    expect(captureStartSizes(layout(), ['zz']).get('zz')).toEqual({ w: 1, h: 1 });
  });
});

describe('groupMovePassengers', () => {
  const starts = captureStartPositions(layout(), ['a', 'b', 'c']);

  it('moves the others by the distance the anchor moved', () => {
    const result = groupMovePassengers(layout(), 'a', starts, 2, 3, limits);
    expect(result.get('b')).toEqual({ x: 5, y: 4 });
    expect(result.get('c')).toEqual({ x: 8, y: 2 });
    expect(result.has('a')).toBe(false);
  });

  it('keeps a passenger inside the columns and above row 0', () => {
    const result = groupMovePassengers(layout(), 'a', starts, 0, 0, limits);
    expect(result.get('b')).toEqual({ x: 3, y: 1 });
    const far = groupMovePassengers(layout(), 'a', starts, 8, 0, limits);
    expect(far.get('c')).toEqual({ x: 8, y: 0 });
    const negative = groupMovePassengers(layout(), 'b', starts, 0, 0, limits);
    expect(negative.get('a')).toEqual({ x: 0, y: 0 });
  });

  it('keeps a passenger within maxRows', () => {
    const result = groupMovePassengers(layout(), 'a', starts, 1, 20, { colNum: 10, maxRows: 6 });
    expect(result.get('b')).toEqual({ x: 4, y: 5 });
    expect(result.get('c')?.y).toBe(4);
  });

  it('skips static items and items that are not draggable', () => {
    const all = captureStartPositions(layout(), ['a', 's', 'n']);
    expect(groupMovePassengers(layout(), 'a', all, 3, 3, limits).size).toBe(0);
  });

  it('skips an id that has left the layout', () => {
    const gone = captureStartPositions(layout(), ['a', 'b']);
    expect(groupMovePassengers([{ i: 'a', x: 1, y: 1, w: 2, h: 2 }], 'a', gone, 2, 2, limits).size).toBe(0);
  });

  it('does nothing when the anchor is not part of the group', () => {
    expect(groupMovePassengers(layout(), 'zz', starts, 3, 3, limits).size).toBe(0);
  });

  it('gives no movement for an anchor that did not move', () => {
    const result = groupMovePassengers(layout(), 'a', starts, 1, 1, limits);
    expect(result.get('b')).toEqual({ x: 4, y: 2 });
  });
});

describe('groupResizePassengers', () => {
  const starts = captureStartSizes(layout(), ['a', 'b', 'c']);

  it('grows the others by the number of cells the anchor grew', () => {
    const result = groupResizePassengers(layout(), 'a', starts, 3, 3, limits);
    expect(result.get('b')).toEqual({ w: 3, h: 2 });
    expect(result.has('a')).toBe(false);
  });

  it('respects minW/maxW/minH/maxH of a passenger', () => {
    const grow = groupResizePassengers(layout(), 'a', starts, 6, 6, limits);
    // `c` starts at column 8, so only two columns are left to it; its maxH of 3 limits the height.
    expect(grow.get('c')).toEqual({ w: 2, h: 3 });
    const shrink = groupResizePassengers(layout(), 'a', starts, 1, 1, limits);
    expect(shrink.get('c')).toEqual({ w: 2, h: 2 });
  });

  it('never goes below one cell', () => {
    const result = groupResizePassengers(layout(), 'a', captureStartSizes(layout(), ['a', 'b']), 1, 1, limits);
    expect(result.get('b')).toEqual({ w: 1, h: 1 });
  });

  it('keeps a passenger inside the columns to the right of it', () => {
    const wide = groupResizePassengers(layout(), 'a', captureStartSizes(layout(), ['a', 'b']), 10, 2, limits);
    expect(wide.get('b')).toEqual({ w: 6, h: 1 });
  });

  it('keeps a passenger within maxRows', () => {
    const result = groupResizePassengers(layout(), 'a', captureStartSizes(layout(), ['a', 'b']), 2, 20, { colNum: 10, maxRows: 5 });
    expect(result.get('b')?.h).toBe(3);
  });

  it('skips static items and items that are not resizable', () => {
    const all = captureStartSizes(layout(), ['a', 's', 'n']);
    expect(groupResizePassengers(layout(), 'a', all, 3, 3, limits).size).toBe(0);
  });

  it('skips an id that has left the layout and ignores an anchor outside the group', () => {
    expect(groupResizePassengers([{ i: 'a', x: 1, y: 1, w: 2, h: 2 }], 'a', starts, 3, 3, limits).size).toBe(0);
    expect(groupResizePassengers(layout(), 'zz', starts, 3, 3, limits).size).toBe(0);
  });
});
