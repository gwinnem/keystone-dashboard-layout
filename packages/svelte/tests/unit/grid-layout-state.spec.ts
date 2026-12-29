/** The grid's own calculations: layout validation, container height and style, grid lines, compaction, duplicating, and a plain move and resize. */
import { describe, expect, it, vi } from 'vitest';
import { ECompactType, EErrorMessage } from 'keystone-dashboard-layout-core';
import type { ICompactor, TLayout } from 'keystone-dashboard-layout-core';
import {
  SEED_CONTAINER_WIDTH,
  applyMove,
  applyResize,
  assertValidLayout,
  buildRootClass,
  buildRootStyle,
  calcContainerHeight,
  calcItemPixelSize,
  compactToLayout,
  duplicateLayoutItem,
  forceCompact,
  layoutsEqual,
  resolveCompactor,
} from '../../src/components/Grid/grid-layout-state';
import type { IGridOperationSettings } from '../../src/components/Grid/grid-layout-state';

const makeLayout = (): TLayout => [
  { i: 'a', x: 0, y: 0, w: 2, h: 2 },
  { i: 'b', x: 2, y: 0, w: 2, h: 1 },
];

const settings: IGridOperationSettings = {
  colNum: 12,
  rowHeight: 150,
  margin: [10, 10],
  containerWidth: 1210,
  preventCollision: false,
  compactType: ECompactType.VERTICAL,
  compactor: null,
};

describe('SEED_CONTAINER_WIDTH', () => {
  it('matches the width the React package seeds before measuring', () => {
    expect(SEED_CONTAINER_WIDTH).toBe(100);
  });
});

describe('assertValidLayout', () => {
  it('accepts an empty layout', () => {
    expect(() => assertValidLayout([])).not.toThrow();
  });

  it('accepts a valid layout with string and number ids', () => {
    expect(() => assertValidLayout([{ i: 'a', x: 0, y: 0, w: 1, h: 1 }, { i: 2, x: 1, y: 0, w: 1, h: 1 }])).not.toThrow();
  });

  it('throws the core validator message for an item with missing keys', () => {
    const invalid = [{ i: 'a', x: 0 }] as unknown as TLayout;
    expect(() => assertValidLayout(invalid)).toThrowError(EErrorMessage.INVALID_LAYOUT_VALIDATED);
  });

  it('throws for an optional key of the wrong type', () => {
    const invalid = [{ i: 'a', x: 0, y: 0, w: 1, h: 1, isDraggable: 'yes' }] as unknown as TLayout;
    expect(() => assertValidLayout(invalid)).toThrowError(EErrorMessage.INVALID_LAYOUT_VALIDATED);
  });
});

describe('calcContainerHeight', () => {
  it('is one vertical margin for an empty layout', () => {
    expect(calcContainerHeight([], 150, [10, 10])).toBe(10);
  });

  it('covers every occupied row plus the margins', () => {
    expect(calcContainerHeight(makeLayout(), 150, [10, 10])).toBe(330);
  });

  it('uses the vertical margin, not the horizontal one', () => {
    expect(calcContainerHeight(makeLayout(), 100, [99, 20])).toBe(2 * 120 + 20);
  });
});

describe('buildRootStyle', () => {
  it('includes the height and the transition properties when auto-size is on', () => {
    expect(buildRootStyle(true, 330, 200, 'ease')).toBe('height:330px;--kdl-transition-duration:200ms;--kdl-transition-timing:ease');
  });

  it('omits the height when auto-size is off', () => {
    expect(buildRootStyle(false, 330, 500, 'linear')).toBe('--kdl-transition-duration:500ms;--kdl-transition-timing:linear');
  });
});

describe('buildRootClass', () => {
  it('is the base class alone without an extra class', () => {
    expect(buildRootClass(undefined)).toBe('kdl-grid-layout');
    expect(buildRootClass('')).toBe('kdl-grid-layout');
  });

  it('appends an extra class', () => {
    expect(buildRootClass('mine')).toBe('kdl-grid-layout mine');
  });
});

describe('resolveCompactor', () => {
  it('prefers a custom compactor', () => {
    const custom: ICompactor = { type: 'custom', compact: layout => layout };
    expect(resolveCompactor(ECompactType.VERTICAL, custom)).toBe(custom);
  });

  it('falls back to the built-in compactor for the compact type', () => {
    expect(resolveCompactor(ECompactType.VERTICAL, null).type).toBe('vertical');
    expect(resolveCompactor(ECompactType.NONE, undefined).type).toBe('none');
    expect(resolveCompactor(ECompactType.HORIZONTAL, null).type).toBe('horizontal');
  });
});

describe('compactToLayout', () => {
  it('floats an item up to the first free row', () => {
    const result = compactToLayout([{ i: 'a', x: 0, y: 5, w: 2, h: 2 }], 12, ECompactType.VERTICAL, null);
    expect(result[0].y).toBe(0);
  });

  it('pulls an item that overflows the columns back inside', () => {
    const result = compactToLayout([{ i: 'a', x: 11, y: 0, w: 3, h: 1 }], 12, ECompactType.VERTICAL, null);
    expect(result[0].x).toBe(9);
  });

  it('never mutates the input layout', () => {
    const input: TLayout = [{ i: 'a', x: 11, y: 5, w: 3, h: 1 }];
    compactToLayout(input, 12, ECompactType.VERTICAL, null);
    expect(input[0]).toEqual({ i: 'a', x: 11, y: 5, w: 3, h: 1 });
  });

  it('leaves a gap when compaction is off', () => {
    const result = compactToLayout([{ i: 'a', x: 0, y: 5, w: 2, h: 2 }], 12, ECompactType.NONE, null);
    expect(result[0].y).toBe(5);
  });

  it('uses a custom compactor when given', () => {
    const custom: ICompactor = { type: 'custom', compact: layout => layout.map(item => ({ ...item, y: 7 })) };
    const result = compactToLayout([{ i: 'a', x: 0, y: 0, w: 1, h: 1 }], 12, ECompactType.VERTICAL, custom);
    expect(result[0].y).toBe(7);
  });

  it('returns an empty layout for an empty layout', () => {
    expect(compactToLayout([], 12, ECompactType.VERTICAL, null)).toEqual([]);
  });

  it('tells the compactor the column count and the compact type', () => {
    const compact = vi.fn((layout: TLayout): TLayout => layout);
    compactToLayout(makeLayout(), 8, ECompactType.HORIZONTAL, { type: 'custom', compact });
    expect(compact).toHaveBeenCalledTimes(1);
    expect(compact.mock.calls[0].slice(1)).toEqual([8, { compactType: ECompactType.HORIZONTAL }]);
  });
});

describe('layoutsEqual', () => {
  it('is true for identical placements', () => {
    expect(layoutsEqual(makeLayout(), makeLayout())).toBe(true);
    expect(layoutsEqual([], [])).toBe(true);
  });

  it('is false when the lengths differ', () => {
    expect(layoutsEqual(makeLayout(), makeLayout().slice(1))).toBe(false);
  });

  it('is false when one layout is a prefix of the other, in either order', () => {
    expect(layoutsEqual(makeLayout().slice(0, 1), makeLayout())).toBe(false);
    expect(layoutsEqual(makeLayout(), makeLayout().slice(0, 1))).toBe(false);
  });

  it.each(['i', 'x', 'y', 'w', 'h'] as const)('is false when %s differs', key => {
    const changed = makeLayout();
    (changed[1] as unknown as Record<string, unknown>)[key] = key === 'i' ? 'z' : 9;
    expect(layoutsEqual(makeLayout(), changed)).toBe(false);
  });
});

describe('applyMove', () => {
  it('moves an item and returns the new layout and the item', () => {
    const result = applyMove(makeLayout(), 'b', 5, 0, settings);
    expect(result?.item).toMatchObject({ i: 'b', x: 5, y: 0 });
    expect(result?.layout).toHaveLength(2);
  });

  it('never mutates the input layout', () => {
    const input = makeLayout();
    applyMove(input, 'b', 5, 0, settings);
    expect(input).toEqual(makeLayout());
  });

  it('keeps the item inside the columns', () => {
    expect(applyMove(makeLayout(), 'a', 99, 0, settings)?.item.x).toBe(10);
    expect(applyMove(makeLayout(), 'a', -4, 0, settings)?.item.x).toBe(0);
  });

  it('never moves above row 0', () => {
    expect(applyMove(makeLayout(), 'b', 5, -3, settings)?.item.y).toBe(0);
  });

  it('returns null for an unknown id', () => {
    expect(applyMove(makeLayout(), 'nope', 1, 1, settings)).toBeNull();
  });

  it('returns null for a static item', () => {
    const layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true }];
    expect(applyMove(layout, 'a', 5, 5, settings)).toBeNull();
  });

  it('finds a numeric id', () => {
    const layout: TLayout = [{ i: 1, x: 0, y: 0, w: 2, h: 2 }];
    expect(applyMove(layout, 1, 4, 0, settings)?.item.x).toBe(4);
  });

  it('pushes the colliding item away by default', () => {
    const result = applyMove(makeLayout(), 'b', 0, 0, settings);
    expect(result?.item).toMatchObject({ x: 0, y: 0 });
    expect(result?.layout.find(item => item.i === 'a')?.y).toBeGreaterThanOrEqual(1);
  });

  it('keeps the item in place when preventCollision blocks the move', () => {
    const result = applyMove(makeLayout(), 'b', 0, 0, { ...settings, preventCollision: true });
    expect(result?.item).toMatchObject({ x: 2, y: 0 });
  });

  it('tells the compactor the column count and the compact type', () => {
    const compact = vi.fn((layout: TLayout): TLayout => layout);
    applyMove(makeLayout(), 'b', 5, 0, { ...settings, colNum: 8, compactType: ECompactType.HORIZONTAL, compactor: { type: 'custom', compact } });
    expect(compact).toHaveBeenCalledTimes(1);
    expect(compact.mock.calls[0].slice(1)).toEqual([8, { compactType: ECompactType.HORIZONTAL }]);
  });

  it('leaves an entry that was not static without an isStatic flag', () => {
    const result = applyMove(makeLayout(), 'b', 5, 0, settings);
    expect(result?.item).not.toHaveProperty('isStatic');
    expect(result?.layout.every(entry => !('isStatic' in entry))).toBe(true);
  });

  it('moves the colliding item up out of the way as a user drag does, when there is room above', () => {
    const layout: TLayout = [
      { i: 'a', x: 0, y: 3, w: 2, h: 2 },
      { i: 'b', x: 4, y: 0, w: 2, h: 2 },
    ];
    // Dropping b on row 2 overlaps a; with no compaction a goes to the free space above b, not below it.
    const result = applyMove(layout, 'b', 0, 2, { ...settings, compactType: ECompactType.NONE });
    expect(result?.layout.find(entry => entry.i === 'a')?.y).toBe(0);
    expect(result?.item).toMatchObject({ x: 0, y: 2 });
  });

  it('compacts with the given compact type afterwards', () => {
    const result = applyMove(makeLayout(), 'b', 5, 6, settings);
    expect(result?.item.y).toBe(0);
    const noCompaction = applyMove(makeLayout(), 'b', 5, 6, { ...settings, compactType: ECompactType.NONE });
    expect(noCompaction?.item.y).toBe(6);
  });
});

describe('applyResize', () => {
  it('resizes an item', () => {
    const result = applyResize(makeLayout(), 'a', 4, 3, settings);
    expect(result?.item).toMatchObject({ w: 4, h: 3 });
  });

  it('never mutates the input layout', () => {
    const input = makeLayout();
    applyResize(input, 'a', 4, 3, settings);
    expect(input).toEqual(makeLayout());
  });

  it('keeps at least one cell', () => {
    const result = applyResize(makeLayout(), 'a', 0, -2, settings);
    expect(result?.item).toMatchObject({ w: 1, h: 1 });
  });

  it('tells the compactor the column count and the compact type', () => {
    const compact = vi.fn((layout: TLayout): TLayout => layout);
    applyResize(makeLayout(), 'a', 3, 3, { ...settings, colNum: 8, compactType: ECompactType.HORIZONTAL, compactor: { type: 'custom', compact } });
    expect(compact).toHaveBeenCalledTimes(1);
    expect(compact.mock.calls[0].slice(1)).toEqual([8, { compactType: ECompactType.HORIZONTAL }]);
  });

  it('respects minW, maxW, minH and maxH', () => {
    const layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 3, h: 3, minW: 2, maxW: 5, minH: 2, maxH: 4 }];
    expect(applyResize(layout, 'a', 1, 1, settings)?.item).toMatchObject({ w: 2, h: 2 });
    expect(applyResize(layout, 'a', 9, 9, settings)?.item).toMatchObject({ w: 5, h: 4 });
  });

  it('stops at the right edge of the columns', () => {
    const result = applyResize(makeLayout(), 'b', 99, 1, settings);
    expect(result?.item.w).toBe(10);
  });

  it('returns null for an unknown id and for a static item', () => {
    expect(applyResize(makeLayout(), 'nope', 2, 2, settings)).toBeNull();
    expect(applyResize([{ i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true }], 'a', 4, 4, settings)).toBeNull();
  });
});

describe('applyMove / applyResize: per-item overrides', () => {
  it('treats an item made static by an override as immovable', () => {
    expect(applyMove(makeLayout(), 'a', 5, 5, settings, { isStatic: true })).toBeNull();
    expect(applyResize(makeLayout(), 'a', 4, 4, settings, { isStatic: true })).toBeNull();
  });

  it('lets an override make a static layout entry movable', () => {
    const layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true }];
    expect(applyMove(layout, 'a', 5, 0, settings, { isStatic: false })?.item.x).toBe(5);
  });

  it('keeps the entry static in the returned layout after an override moved it', () => {
    const layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true }];
    const result = applyMove(layout, 'a', 5, 0, settings, { isStatic: false });
    expect(result?.item).toMatchObject({ x: 5, y: 0, isStatic: true });
    expect(result?.layout.find(entry => entry.i === 'a')?.isStatic).toBe(true);
    // The input is untouched.
    expect(layout[0]).toEqual({ i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true });
  });

  it('clamps a freed static entry to the columns and to row 0', () => {
    const layout: TLayout = [{ i: 'a', x: 3, y: 0, w: 2, h: 2, isStatic: true }];
    expect(applyMove(layout, 'a', 99, -4, settings, { isStatic: false })?.item).toMatchObject({ x: 10, y: 0 });
  });

  it('takes the size limits from the override over the layout entry', () => {
    const layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 3, h: 3, minW: 1, maxW: 9, minH: 1, maxH: 9 }];
    const limits = { minW: 2, maxW: 4, minH: 2, maxH: 5 };
    expect(applyResize(layout, 'a', 1, 1, settings, limits)?.item).toMatchObject({ w: 2, h: 2 });
    expect(applyResize(layout, 'a', 9, 9, settings, limits)?.item).toMatchObject({ w: 4, h: 5 });
  });

  it('falls back to the layout entry limits when an override leaves one unset', () => {
    const layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 3, h: 3, maxW: 5 }];
    expect(applyResize(layout, 'a', 9, 1, settings, { minH: 1 })?.item.w).toBe(5);
  });
});

describe('forceCompact', () => {
  const scattered = (): TLayout => [{ i: 'a', x: 0, y: 5, w: 2, h: 2 }];

  it('compacts vertically even when the compact type is none', () => {
    expect(forceCompact(scattered(), 12, ECompactType.NONE, null)[0].y).toBe(0);
  });

  it('keeps the chosen direction otherwise', () => {
    const layout: TLayout = [{ i: 'a', x: 5, y: 0, w: 2, h: 2 }];
    const horizontal = forceCompact(layout, 12, ECompactType.HORIZONTAL, null)[0];
    expect(horizontal).toMatchObject({ x: 0, y: 0 });
    // Vertical compaction leaves x alone, so it is told apart from the fallback above.
    expect(forceCompact(layout, 12, ECompactType.VERTICAL, null)[0].x).toBe(5);
  });

  it('lets a custom compactor win, also for compact type none', () => {
    const custom: ICompactor = { type: 'custom', compact: layout => layout.map(item => ({ ...item, y: 7 })) };
    expect(forceCompact(scattered(), 12, ECompactType.NONE, custom)[0].y).toBe(7);
  });

  it('never mutates the input and handles an empty layout', () => {
    const input = scattered();
    forceCompact(input, 12, ECompactType.NONE, null);
    expect(input[0].y).toBe(5);
    expect(forceCompact([], 12, ECompactType.NONE, null)).toEqual([]);
  });
});

describe('duplicateLayoutItem', () => {
  it('adds a copy directly below the source with a -copy id', () => {
    const result = duplicateLayoutItem(makeLayout(), 'a');
    expect(result?.id).toBe('a-copy');
    expect(result?.layout).toHaveLength(3);
    expect(result?.layout[2]).toEqual({ i: 'a-copy', x: 0, y: 2, w: 2, h: 2 });
  });

  it('picks the first free -copy-N id', () => {
    const layout: TLayout = [...makeLayout(), { i: 'a-copy', x: 4, y: 0, w: 1, h: 1 }];
    expect(duplicateLayoutItem(layout, 'a')?.id).toBe('a-copy-2');
    const more: TLayout = [...layout, { i: 'a-copy-2', x: 5, y: 0, w: 1, h: 1 }];
    expect(duplicateLayoutItem(more, 'a')?.id).toBe('a-copy-3');
  });

  it('treats ids as text when it looks for a free one', () => {
    const layout: TLayout = [{ i: 7, x: 0, y: 0, w: 1, h: 1 }, { i: '7-copy', x: 1, y: 0, w: 1, h: 1 }];
    expect(duplicateLayoutItem(layout, 7)?.id).toBe('7-copy-2');
  });

  it('copies the optional fields but not the moved flag', () => {
    const layout: TLayout = [{ i: 'a', x: 1, y: 1, w: 2, h: 3, minW: 2, isDraggable: false, moved: true }];
    const copy = duplicateLayoutItem(layout, 'a')?.layout[1];
    expect(copy).toEqual({ i: 'a-copy', x: 1, y: 4, w: 2, h: 3, minW: 2, isDraggable: false });
    expect(copy).not.toHaveProperty('moved');
  });

  it('returns null for an unknown id', () => {
    expect(duplicateLayoutItem(makeLayout(), 'nope')).toBeNull();
    expect(duplicateLayoutItem([], 'a')).toBeNull();
  });

  it('never mutates the input layout', () => {
    const input = makeLayout();
    duplicateLayoutItem(input, 'a');
    expect(input).toEqual(makeLayout());
  });
});

describe('calcItemPixelSize', () => {
  it('returns [height, width] in pixels, counting the margins between cells', () => {
    const [heightPx, widthPx] = calcItemPixelSize({ i: 'a', x: 0, y: 0, w: 3, h: 2 }, { rowHeight: 100, margin: [10, 10], colWidth: 90 });
    expect(heightPx).toBe(210);
    expect(widthPx).toBe(290);
  });

  it('uses the horizontal margin for the width and the vertical one for the height', () => {
    const [heightPx, widthPx] = calcItemPixelSize({ i: 'a', x: 0, y: 0, w: 2, h: 2 }, { rowHeight: 100, margin: [5, 20], colWidth: 50 });
    expect(heightPx).toBe(220);
    expect(widthPx).toBe(105);
  });
});
