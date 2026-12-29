/** `applyMove` and `applyResize` with the collision options: pushing, swapping, `preventCollision`, size limits, static items and the row limit. */
import { describe, expect, it } from 'vitest';
import { ECompactType, createSwapDragState } from 'keystone-dashboard-layout-core';
import type { TLayout } from 'keystone-dashboard-layout-core';
import { applyMove, applyResize } from '../../src/components/Grid/grid-layout-state';
import type { IGridOperationSettings } from '../../src/components/Grid/grid-layout-state';

/** Compaction off, so the position an operation puts an item at is the position the assertions see. */
const settings: IGridOperationSettings = {
  colNum: 12,
  rowHeight: 150,
  margin: [10, 10],
  containerWidth: 1210,
  preventCollision: false,
  compactType: ECompactType.NONE,
  compactor: null,
};

const find = (layout: TLayout, id: string): NonNullable<TLayout[number]> => layout.find(item => item.i === id) as NonNullable<TLayout[number]>;

describe('applyMove: maxRows', () => {
  const layout = (): TLayout => [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }];

  it('keeps the item inside the rows, using its own height', () => {
    expect(applyMove(layout(), 'a', 0, 10, { ...settings, maxRows: 4 })?.item.y).toBe(2);
  });

  it('allows a move that stays inside the rows', () => {
    expect(applyMove(layout(), 'a', 0, 2, { ...settings, maxRows: 4 })?.item.y).toBe(2);
  });

  it('has no row limit when maxRows is not given, or is Infinity', () => {
    expect(applyMove(layout(), 'a', 0, 10, settings)?.item.y).toBe(10);
    expect(applyMove(layout(), 'a', 0, 10, { ...settings, maxRows: Infinity })?.item.y).toBe(10);
  });

  it('puts an item taller than maxRows at row 0', () => {
    expect(applyMove([{ i: 'a', x: 0, y: 0, w: 2, h: 6 }], 'a', 0, 3, { ...settings, maxRows: 4 })?.item.y).toBe(0);
  });

  it('never goes above row 0', () => {
    expect(applyMove([{ i: 'a', x: 0, y: 3, w: 2, h: 2 }], 'a', 0, -5, { ...settings, maxRows: 4 })?.item.y).toBe(0);
  });
});

describe('applyMove: collisionMode swap', () => {
  const layout = (): TLayout => [
    { i: 'a', x: 0, y: 0, w: 2, h: 2 },
    { i: 'b', x: 2, y: 0, w: 2, h: 2 },
  ];

  it('trades places with the item it lands on', () => {
    const state = createSwapDragState(layout()[0]);
    const result = applyMove(layout(), 'a', 2, 0, { ...settings, collisionMode: 'swap' }, {}, state);
    expect(find(result?.layout ?? [], 'a')).toMatchObject({ x: 2, y: 0 });
    expect(find(result?.layout ?? [], 'b')).toMatchObject({ x: 0, y: 0 });
    expect(result?.item).toMatchObject({ i: 'a', x: 2, y: 0 });
  });

  it('pushes the other item away in the default mode, even with a swap state', () => {
    const state = createSwapDragState(layout()[0]);
    const result = applyMove(layout(), 'a', 2, 0, { ...settings, collisionMode: 'push' }, {}, state);
    const b = find(result?.layout ?? [], 'b');
    expect(b.x === 0 && b.y === 0).toBe(false);
  });

  it('pushes when the mode is not set', () => {
    const state = createSwapDragState(layout()[0]);
    const result = applyMove(layout(), 'a', 2, 0, settings, {}, state);
    const b = find(result?.layout ?? [], 'b');
    expect(b.x === 0 && b.y === 0).toBe(false);
  });

  it('pushes in swap mode when there is no swap state, as before a drag has begun', () => {
    const result = applyMove(layout(), 'a', 2, 0, { ...settings, collisionMode: 'swap' });
    const b = find(result?.layout ?? [], 'b');
    expect(b.x === 0 && b.y === 0).toBe(false);
  });

  it('moves normally in swap mode when nothing is in the way', () => {
    const state = createSwapDragState(layout()[0]);
    const result = applyMove(layout(), 'a', 6, 0, { ...settings, collisionMode: 'swap' }, {}, state);
    expect(find(result?.layout ?? [], 'a')).toMatchObject({ x: 6, y: 0 });
    expect(find(result?.layout ?? [], 'b')).toMatchObject({ x: 2, y: 0 });
  });

  it('does not mutate the layout it is given', () => {
    const input = layout();
    const before = JSON.stringify(input);
    applyMove(input, 'a', 2, 0, { ...settings, collisionMode: 'swap' }, {}, createSwapDragState(input[0]));
    expect(JSON.stringify(input)).toBe(before);
  });

  it('swaps again on the next tick and puts the first swap back when the pointer moves on', () => {
    const state = createSwapDragState(layout()[0]);
    const first = applyMove(layout(), 'a', 2, 0, { ...settings, collisionMode: 'swap' }, {}, state);
    const second = applyMove(first?.layout ?? [], 'a', 6, 0, { ...settings, collisionMode: 'swap' }, {}, state);
    expect(find(second?.layout ?? [], 'a')).toMatchObject({ x: 6, y: 0 });
    expect(find(second?.layout ?? [], 'b')).toMatchObject({ x: 2, y: 0 });
  });
});

describe('applyResize: position and maxRows', () => {
  const layout = (): TLayout => [{ i: 'a', x: 4, y: 2, w: 2, h: 2 }];

  it('keeps the position when none is given', () => {
    expect(applyResize(layout(), 'a', 3, 3, settings)?.item).toMatchObject({ x: 4, y: 2, w: 3, h: 3 });
  });

  it('moves the item when a position is given, as a left or top edge resize does', () => {
    expect(applyResize(layout(), 'a', 3, 3, settings, {}, { x: 3, y: 1 })?.item).toMatchObject({ x: 3, y: 1, w: 3, h: 3 });
  });

  it('measures the width limit from the new position', () => {
    expect(applyResize(layout(), 'a', 8, 2, settings, {}, { x: 2, y: 2 })?.item).toMatchObject({ x: 2, w: 8 });
    expect(applyResize(layout(), 'a', 20, 2, settings, {}, { x: 2, y: 2 })?.item).toMatchObject({ x: 2, w: 10 });
  });

  it('measures the width limit from the old position without a position', () => {
    expect(applyResize(layout(), 'a', 20, 2, settings)?.item.w).toBe(8);
  });

  it('keeps a position that is past the right edge inside the columns', () => {
    expect(applyResize(layout(), 'a', 5, 2, settings, {}, { x: 11, y: 2 })?.item).toMatchObject({ x: 11, w: 1 });
  });

  it('keeps the minimum width inside the columns when the new position leaves less room than that', () => {
    // minW 3 does not fit at column 11 of 12, so the item is pulled back to column 9 where its 3 columns fit.
    expect(applyResize([{ i: 'a', x: 4, y: 2, w: 2, h: 2, minW: 3 }], 'a', 5, 2, settings, {}, { x: 11, y: 2 })?.item).toMatchObject({ x: 9, w: 3 });
  });

  it('never moves the item above row 0 or left of column 0', () => {
    expect(applyResize(layout(), 'a', 2, 2, settings, {}, { x: -3, y: -4 })?.item).toMatchObject({ x: 0, y: 0 });
  });

  it('limits the height to maxRows from the item row', () => {
    expect(applyResize(layout(), 'a', 2, 9, { ...settings, maxRows: 5 })?.item.h).toBe(3);
  });

  it('limits the height from the new row when a position is given', () => {
    expect(applyResize(layout(), 'a', 2, 9, { ...settings, maxRows: 5 }, {}, { x: 4, y: 1 })?.item.h).toBe(4);
  });

  it('has no height limit without maxRows', () => {
    expect(applyResize(layout(), 'a', 2, 9, settings)?.item.h).toBe(9);
    expect(applyResize(layout(), 'a', 2, 9, { ...settings, maxRows: Infinity })?.item.h).toBe(9);
  });

  it('still lets the item keep its minimum height inside a small maxRows', () => {
    expect(applyResize([{ i: 'a', x: 0, y: 4, w: 2, h: 2, minH: 3 }], 'a', 2, 9, { ...settings, maxRows: 5 })?.item.h).toBe(3);
  });

  it('respects maxH together with maxRows, whichever is smaller', () => {
    expect(applyResize([{ i: 'a', x: 0, y: 0, w: 2, h: 2, maxH: 2 }], 'a', 2, 9, { ...settings, maxRows: 5 })?.item.h).toBe(2);
    expect(applyResize([{ i: 'a', x: 0, y: 0, w: 2, h: 2, maxH: 8 }], 'a', 2, 9, { ...settings, maxRows: 5 })?.item.h).toBe(5);
  });

  it('does not mutate the layout it is given', () => {
    const input = layout();
    const before = JSON.stringify(input);
    applyResize(input, 'a', 3, 3, settings, {}, { x: 1, y: 1 });
    expect(JSON.stringify(input)).toBe(before);
  });
});
