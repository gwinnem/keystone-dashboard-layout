/** The helpers of dragging between grids: routing a drop to the grid under the pointer, placing the dropped item, removing the one that left, and layout ids. */
import { describe, expect, it, vi } from 'vitest';
import { ECompactType } from 'keystone-dashboard-layout-core';
import type { ICrossGridZone, ILayoutItem, TLayout } from 'keystone-dashboard-layout-core';
import { elementRect, generateLayoutId, placeDroppedItem, removeLayoutItem, routeDrop } from '../../src/components/Grid/grid-cross-grid';

const item: ILayoutItem = { i: 'x', x: 7, y: 7, w: 2, h: 1, isStatic: false };

const zone = (disabled = false): ICrossGridZone => ({
  layoutId: 'target',
  isExternalDropDisabled: () => disabled,
  getRect: () => null,
  acceptDrop: vi.fn(),
  rejectDrop: vi.fn(),
});

describe('generateLayoutId', () => {
  it('never repeats', () => {
    const ids = new Set([generateLayoutId(), generateLayoutId(), generateLayoutId()]);
    expect(ids.size).toBe(3);
    expect([...ids][0]).toMatch(/^kdl-grid-\d+$/);
  });
});

describe('elementRect', () => {
  it('reads the rectangle of an element and gives null without one', () => {
    const element = document.createElement('div');
    expect(elementRect(element)).toEqual(element.getBoundingClientRect());
    expect(elementRect(null)).toBeNull();
    expect(elementRect(undefined)).toBeNull();
  });
});

describe('placeDroppedItem', () => {
  const none = { colNum: 4, compactType: ECompactType.NONE, compactor: null } as const;

  it('puts the item in the first free place and keeps its other fields', () => {
    const layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 2, h: 1 }];
    const placed = placeDroppedItem(layout, item, none.colNum, none.compactType, none.compactor);
    expect(placed.item).toMatchObject({ i: 'x', x: 2, y: 0, w: 2, h: 1, isStatic: false });
    expect(placed.layout.map(entry => entry.i)).toEqual(['a', 'x']);
  });

  it('uses a gap above the bottom, not only the bottom row', () => {
    const layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 4, h: 1 }, { i: 'b', x: 0, y: 3, w: 4, h: 1 }];
    expect(placeDroppedItem(layout, item, none.colNum, none.compactType, none.compactor).item).toMatchObject({ x: 0, y: 1 });
  });

  it('compacts after placing', () => {
    const placed = placeDroppedItem([], item, 4, ECompactType.VERTICAL, null);
    expect(placed.item).toMatchObject({ x: 0, y: 0 });
  });

  it('tells the compactor the column count and the compact type', () => {
    const compact = vi.fn((entries: TLayout) => entries);
    placeDroppedItem([], item, 6, ECompactType.HORIZONTAL, { type: 'spy', compact });
    expect(compact).toHaveBeenCalledWith(expect.any(Array), 6, { compactType: ECompactType.HORIZONTAL });
  });

  it('does not change the layout it was given', () => {
    const layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 2, h: 1 }];
    placeDroppedItem(layout, item, 4, ECompactType.NONE, null);
    expect(layout).toEqual([{ i: 'a', x: 0, y: 0, w: 2, h: 1 }]);
  });
});

describe('removeLayoutItem', () => {
  it('removes by id without changing the input', () => {
    const layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 1, h: 1 }, { i: 3, x: 1, y: 0, w: 1, h: 1 }];
    expect(removeLayoutItem(layout, 3).map(entry => entry.i)).toEqual(['a']);
    expect(layout).toHaveLength(2);
    expect(removeLayoutItem(layout, 'zz')).toHaveLength(2);
  });
});

describe('routeDrop', () => {
  it('reports none when no grid is under the pointer', () => {
    expect(routeDrop(() => undefined, { x: 1, y: 2 }, item, 'source')).toBe('none');
  });

  it('asks the finder about the point and leaves the source grid out', () => {
    const find = vi.fn(() => undefined);
    routeDrop(find, { x: 1, y: 2 }, item, 'source');
    expect(find).toHaveBeenCalledWith(1, 2, 'source');
  });

  it('hands a copy of the item to a grid that accepts it', () => {
    const target = zone();
    expect(routeDrop(() => target, { x: 0, y: 0 }, item, 'source')).toBe('accepted');
    expect(target.acceptDrop).toHaveBeenCalledWith(item, 'source');
    expect((target.acceptDrop as ReturnType<typeof vi.fn>).mock.calls[0][0]).not.toBe(item);
    expect(target.rejectDrop).not.toHaveBeenCalled();
  });

  it('tells a grid that refuses outside drops and keeps the item', () => {
    const target = zone(true);
    expect(routeDrop(() => target, { x: 0, y: 0 }, item, 'source')).toBe('rejected');
    expect(target.rejectDrop).toHaveBeenCalledWith('x', 'source');
    expect(target.acceptDrop).not.toHaveBeenCalled();
  });
});
