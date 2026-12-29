/** Aligning and distributing the selected items (`alignSelection`, `distributeSelection`): every edge and axis, and the cases that change nothing. */
import { describe, expect, it, vi } from 'vitest';
import { ECompactType } from 'keystone-dashboard-layout-core';
import type { ICompactor, TLayout } from 'keystone-dashboard-layout-core';
import { alignSelection, distributeSelection } from '../../src/components/Grid/grid-align';
import type { IAlignSettings } from '../../src/components/Grid/grid-align';

const settings = (overrides: Partial<IAlignSettings> = {}): IAlignSettings => ({ colNum: 12, preventCollision: false, compactType: ECompactType.NONE, compactor: null, ...overrides });
const base = (): TLayout => [
  { i: 'a', x: 2, y: 0, w: 2, h: 2 },
  { i: 'b', x: 6, y: 3, w: 2, h: 1 },
  { i: 'c', x: 0, y: 6, w: 4, h: 1 },
];
const find = (layout: TLayout | null, id: string) => (layout as TLayout).find(item => item.i === id);

describe('alignSelection', () => {
  it('aligns the others to the left edge of the first selected item', () => {
    const result = alignSelection(base(), ['a', 'b', 'c'], 'left', settings());
    expect(find(result, 'a')).toMatchObject({ x: 2, y: 0 });
    expect(find(result, 'b')).toMatchObject({ x: 2, y: 3 });
    expect(find(result, 'c')).toMatchObject({ x: 2, y: 6 });
  });

  it('aligns to the right edge, keeping an item that is already aligned', () => {
    const result = alignSelection(base(), ['a', 'b', 'c'], 'right', settings());
    expect(find(result, 'b')?.x).toBe(2);
    expect(find(result, 'c')?.x).toBe(0);
  });

  it('aligns to the top and to the bottom edge', () => {
    const top = alignSelection(base(), ['a', 'b', 'c'], 'top', settings());
    expect(find(top, 'b')?.y).toBe(0);
    expect(find(top, 'c')?.y).toBe(0);
    // 'c' is left out of the bottom case: at row 1 it would overlap 'a', and the compaction then pushes it below 'a'.
    const bottom = alignSelection(base(), ['a', 'b'], 'bottom', settings());
    expect(find(bottom, 'b')?.y).toBe(1);
  });

  it('aligns to the horizontal and vertical centre', () => {
    const centerX = alignSelection(base(), ['a', 'b', 'c'], 'center-x', settings());
    expect(find(centerX, 'b')?.x).toBe(2);
    expect(find(centerX, 'c')?.x).toBe(1);
    const centerY = alignSelection(base(), ['a', 'b'], 'center-y', settings());
    expect(find(centerY, 'b')?.y).toBe(1);
  });

  it('does nothing for fewer than two selected items', () => {
    expect(alignSelection(base(), [], 'left', settings())).toBeNull();
    expect(alignSelection(base(), ['a'], 'left', settings())).toBeNull();
  });

  it('does nothing when every item is already aligned', () => {
    expect(alignSelection(base(), ['a', 'c'], 'right', settings())).toBeNull();
  });

  it('ignores selected ids that are not in the layout', () => {
    expect(alignSelection(base(), ['a', 'zz'], 'left', settings())).toBeNull();
    expect(alignSelection(base(), ['zz', 'a'], 'left', settings())).toBeNull();
  });

  it('never moves a static item', () => {
    const layout = base();
    layout[1].isStatic = true;
    const result = alignSelection(layout, ['a', 'b', 'c'], 'left', settings());
    expect(find(result, 'b')?.x).toBe(6);
    expect(find(result, 'c')?.x).toBe(2);
    expect(alignSelection([layout[0], layout[1]], ['a', 'b'], 'left', settings())).toBeNull();
  });

  it('skips an item whose new place is taken by an item that is not selected, when collisions are prevented', () => {
    const layout: TLayout = [...base(), { i: 'd', x: 2, y: 3, w: 2, h: 1 }];
    const blocked = alignSelection(layout, ['a', 'b', 'c'], 'left', settings({ preventCollision: true }));
    expect(find(blocked, 'b')?.x).toBe(6);
    expect(find(blocked, 'c')?.x).toBe(2);
    const free = alignSelection(layout, ['a', 'b', 'c'], 'left', settings({ preventCollision: false }));
    expect(find(free, 'b')?.x).toBe(2);
  });

  it('lets selected items overlap each other when collisions are prevented', () => {
    const layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }, { i: 'b', x: 4, y: 0, w: 2, h: 2 }];
    expect(find(alignSelection(layout, ['a', 'b'], 'left', settings({ preventCollision: true })), 'b')?.x).toBe(0);
  });

  it('does not count the item itself as an obstacle, only the items that are not selected', () => {
    // b would land on columns 2 to 3 of row 3. That overlaps its own old place (columns 3 to 4) and d, which is not selected.
    const layout: TLayout = [{ i: 'a', x: 2, y: 0, w: 2, h: 2 }, { i: 'b', x: 3, y: 3, w: 2, h: 1 }, { i: 'd', x: 2, y: 3, w: 1, h: 1 }];
    expect(alignSelection(layout, ['a', 'b'], 'left', settings({ preventCollision: true }))).toBeNull();
    expect(find(alignSelection(layout, ['a', 'b'], 'left', settings({ preventCollision: false })), 'b')?.x).toBe(2);
  });

  it('tells the compactor the column count and the compact type', () => {
    const compact = vi.fn((layout: TLayout) => layout);
    const compactor: ICompactor = { type: 'spy', compact };
    alignSelection(base(), ['a', 'b'], 'top', settings({ colNum: 8, compactType: ECompactType.HORIZONTAL, compactor }));
    expect(compact).toHaveBeenCalledWith(expect.any(Array), 8, { compactType: ECompactType.HORIZONTAL });
  });

  it('compacts afterwards', () => {
    const result = alignSelection(base(), ['a', 'b'], 'top', settings({ compactType: ECompactType.VERTICAL }));
    expect(find(result, 'c')?.y).toBe(2);
  });

  it('does not change the layout it was given', () => {
    const layout = base();
    alignSelection(layout, ['a', 'b', 'c'], 'left', settings());
    expect(layout).toEqual(base());
  });

  it('keeps an item inside the columns', () => {
    const layout: TLayout = [{ i: 'a', x: 11, y: 0, w: 1, h: 1 }, { i: 'b', x: 0, y: 2, w: 3, h: 1 }];
    expect(find(alignSelection(layout, ['a', 'b'], 'left', settings()), 'b')?.x).toBe(9);
  });
});

describe('distributeSelection', () => {
  const row = (): TLayout => [
    { i: 'a', x: 0, y: 0, w: 1, h: 1 },
    { i: 'b', x: 2, y: 0, w: 1, h: 1 },
    { i: 'c', x: 9, y: 0, w: 1, h: 1 },
  ];

  it('spaces the middle item evenly between the outer two', () => {
    const result = distributeSelection(row(), ['a', 'b', 'c'], 'horizontal', settings());
    expect(find(result, 'a')?.x).toBe(0);
    expect(find(result, 'b')?.x).toBe(5);
    expect(find(result, 'c')?.x).toBe(9);
  });

  it('spaces along the vertical axis', () => {
    const column: TLayout = row().map(item => ({ ...item, x: item.y, y: item.x }));
    const result = distributeSelection(column, ['a', 'b', 'c'], 'vertical', settings());
    expect(find(result, 'b')?.y).toBe(5);
  });

  it('does nothing for fewer than three items', () => {
    expect(distributeSelection(row(), ['a', 'b'], 'horizontal', settings())).toBeNull();
    expect(distributeSelection(row(), [], 'horizontal', settings())).toBeNull();
  });

  it('does nothing when the items are already evenly spaced', () => {
    const even: TLayout = [{ i: 'a', x: 0, y: 0, w: 1, h: 1 }, { i: 'b', x: 5, y: 0, w: 1, h: 1 }, { i: 'c', x: 9, y: 0, w: 1, h: 1 }];
    expect(distributeSelection(even, ['a', 'b', 'c'], 'horizontal', settings())).toBeNull();
  });

  it('does not depend on the order of the selected ids', () => {
    expect(find(distributeSelection(row(), ['c', 'a', 'b'], 'horizontal', settings()), 'b')?.x).toBe(5);
  });

  it('never moves a static item', () => {
    const layout = row();
    layout[1].isStatic = true;
    expect(distributeSelection(layout, ['a', 'b', 'c'], 'horizontal', settings())).toBeNull();
  });

  it('skips an item whose new place is taken by an item that is not selected, when collisions are prevented', () => {
    const layout: TLayout = [...row(), { i: 'd', x: 5, y: 0, w: 1, h: 1 }];
    expect(distributeSelection(layout, ['a', 'b', 'c'], 'horizontal', settings({ preventCollision: true }))).toBeNull();
    expect(find(distributeSelection(layout, ['a', 'b', 'c'], 'horizontal', settings({ preventCollision: false })), 'b')?.x).toBe(5);
  });
});
