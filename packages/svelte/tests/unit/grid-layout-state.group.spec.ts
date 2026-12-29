/** `applyMove` and `applyResize` with a group: the selected items move and resize together with the lead item, and the result is compacted as a whole. */
import { describe, expect, it } from 'vitest';
import { ECompactType } from 'keystone-dashboard-layout-core';
import type { TLayout } from 'keystone-dashboard-layout-core';
import { applyMove, applyResize } from '../../src/components/Grid/grid-layout-state';
import type { IGridOperationSettings } from '../../src/components/Grid/grid-layout-state';
import { captureStartPositions, captureStartSizes } from '../../src/components/Grid/grid-group';

const settings: IGridOperationSettings = { colNum: 10, rowHeight: 100, margin: [10, 10], containerWidth: 1000, preventCollision: false, compactType: ECompactType.NONE, compactor: null };
const layout = (): TLayout => [
  { i: 'a', x: 0, y: 0, w: 2, h: 2 },
  { i: 'b', x: 4, y: 0, w: 2, h: 2 },
  { i: 'c', x: 8, y: 6, w: 2, h: 2 },
];
const get = (result: { layout: TLayout } | null, id: string) => (result as { layout: TLayout }).layout.find(item => item.i === id);

describe('applyMove with a group', () => {
  it('moves the other selected items by the same distance', () => {
    const result = applyMove(layout(), 'a', 1, 3, settings, {}, undefined, captureStartPositions(layout(), ['a', 'b']));
    expect(get(result, 'a')).toMatchObject({ x: 1, y: 3 });
    expect(get(result, 'b')).toMatchObject({ x: 5, y: 3 });
    expect(get(result, 'c')).toMatchObject({ x: 8, y: 6 });
  });

  it('measures the distance from the clamped target of the dragged item', () => {
    const result = applyMove(layout(), 'a', -5, 0, settings, {}, undefined, captureStartPositions(layout(), ['a', 'b']));
    expect(get(result, 'a')?.x).toBe(0);
    expect(get(result, 'b')?.x).toBe(4);
  });

  it('keeps the group inside the columns', () => {
    // 'c' would land on column 12 (8 + 4) and is held at the last column it fits, 8.
    const right = applyMove(layout(), 'a', 4, 0, settings, {}, undefined, captureStartPositions(layout(), ['a', 'c']));
    expect(get(right, 'a')?.x).toBe(4);
    expect(get(right, 'c')).toMatchObject({ x: 8, y: 6 });
    // 'a' would land on column -8 (0 - 8) and is held at column 0.
    const left = applyMove(layout(), 'c', 0, 6, settings, {}, undefined, captureStartPositions(layout(), ['c', 'a']));
    expect(get(left, 'c')).toMatchObject({ x: 0, y: 6 });
    expect(get(left, 'a')?.x).toBe(0);
  });

  it('moves a single item as before without a group', () => {
    const result = applyMove(layout(), 'a', 1, 3, settings);
    expect(get(result, 'b')).toMatchObject({ x: 4, y: 0 });
  });

  it('does not change the layout it was given', () => {
    const original = layout();
    applyMove(original, 'a', 1, 3, settings, {}, undefined, captureStartPositions(original, ['a', 'b']));
    expect(original).toEqual(layout());
  });

  it('does nothing for a static item', () => {
    const fixed = layout();
    fixed[0].isStatic = true;
    expect(applyMove(fixed, 'a', 1, 3, settings, {}, undefined, captureStartPositions(fixed, ['a', 'b']))).toBeNull();
  });
});

describe('applyResize with a group', () => {
  it('resizes the other selected items by the same number of cells', () => {
    const result = applyResize(layout(), 'a', 3, 3, settings, {}, undefined, captureStartSizes(layout(), ['a', 'b']));
    expect(get(result, 'a')).toMatchObject({ w: 3, h: 3 });
    expect(get(result, 'b')).toMatchObject({ w: 3, h: 3 });
    expect(get(result, 'c')).toMatchObject({ w: 2, h: 2 });
  });

  it('measures the change from the limited size of the resized item', () => {
    const limited = layout();
    limited[0].maxW = 3;
    const result = applyResize(limited, 'a', 9, 2, settings, {}, undefined, captureStartSizes(limited, ['a', 'b']));
    expect(get(result, 'a')?.w).toBe(3);
    expect(get(result, 'b')?.w).toBe(3);
  });

  it('resizes a single item as before without a group', () => {
    expect(get(applyResize(layout(), 'a', 3, 3, settings), 'b')).toMatchObject({ w: 2, h: 2 });
  });
});
