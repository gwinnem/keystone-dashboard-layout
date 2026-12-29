import { describe, expect, it } from 'vitest';
import { ECompactType, cloneLayout, getCompactor, getLayoutItem, moveElement } from 'keystone-dashboard-layout-core';
import type { TLayout } from 'keystone-dashboard-layout-core';
import { applyMove, applyResize } from '../../src/components/Grid/grid-layout-state';
import type { IGridOperationSettings } from '../../src/components/Grid/grid-layout-state';

/**
 * Behavior matches the other frameworks for the same layout and input (acceptance criterion of the interaction epic).
 *
 * Every placement decision is made by the shared core package, and the Vue package asks it the same way: `moveElement` for the move,
 * then the compactor of the compact type. These tests ask the core directly, as the Vue package does, and require the Svelte
 * `applyMove` and `applyResize` to give the identical layout for the same layout and input, across compact types, collision settings
 * and horizontal shift, so a difference in how the Svelte package wires the core shows up as a failing row.
 */

/** Just what places an item; extra fields the two sides might carry differently do not matter. */
const placed = (layout: TLayout): { i: string | number; x: number; y: number; w: number; h: number }[] => layout.map(({ i, x, y, w, h }) => ({ i, x, y, w, h }));

const COLS = 12;

/** The layouts the cases run on: a row, a column, a mix with a static item, and a crowded block. */
const layouts: Record<string, TLayout> = {
  row: [
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
    { i: 'c', x: 8, y: 0, w: 4, h: 2 },
  ],
  column: [
    { i: 'a', x: 0, y: 0, w: 6, h: 2 },
    { i: 'b', x: 0, y: 2, w: 6, h: 2 },
    { i: 'c', x: 0, y: 4, w: 6, h: 2 },
  ],
  withStatic: [
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 's', x: 4, y: 0, w: 4, h: 3, isStatic: true },
    { i: 'b', x: 8, y: 0, w: 4, h: 2 },
    { i: 'c', x: 0, y: 2, w: 4, h: 2 },
  ],
  block: [
    { i: 'a', x: 0, y: 0, w: 3, h: 3 },
    { i: 'b', x: 3, y: 0, w: 3, h: 3 },
    { i: 'c', x: 0, y: 3, w: 3, h: 3 },
    { i: 'd', x: 3, y: 3, w: 3, h: 3 },
  ],
};

/** Where the first item is dragged to, within the columns so no clamping is involved. */
const targets: [number, number][] = [[0, 0], [1, 0], [4, 0], [6, 1], [2, 3], [8, 2], [0, 5]];

/** The targets an item of this layout can be dropped on without leaving the columns, which the grid would clamp and the core does not. */
const reachable = (layout: TLayout, id: string): [number, number][] => {
  const width = (getLayoutItem(layout, id) as NonNullable<ReturnType<typeof getLayoutItem>>).w;
  return targets.filter(([x]) => x + width <= COLS);
};

const compactTypes: [string, ECompactType][] = [
  ['vertical', ECompactType.VERTICAL],
  ['horizontal', ECompactType.HORIZONTAL],
  ['none', ECompactType.NONE],
];

/** What the Vue package does for a move: the core move, then the core compaction of the compact type. */
function referenceMove(layout: TLayout, id: string, x: number, y: number, compactType: ECompactType, preventCollision: boolean, horizontalShift: boolean): TLayout {
  const copy = cloneLayout(layout);
  const moved = moveElement(copy, getLayoutItem(copy, id) as NonNullable<ReturnType<typeof getLayoutItem>>, x, y, true, horizontalShift, preventCollision);
  return getCompactor(compactType).compact(moved, COLS, { compactType });
}

/** What a call gave: the placed layout, or the message of the error it threw; the core refuses some moves by throwing, and both sides must agree on that too. */
const outcomeOf = (run: () => TLayout | null | undefined): unknown => {
  try {
    return placed(run() ?? []);
  } catch(error) {
    return { threw: (error as Error).message };
  }
};

const settingsFor = (compactType: ECompactType, preventCollision: boolean, horizontalShift: boolean): IGridOperationSettings => ({
  colNum: COLS,
  rowHeight: 150,
  margin: [10, 10],
  containerWidth: 1210,
  preventCollision,
  compactType,
  compactor: null,
  horizontalShift,
});

describe('a move gives the layout the core gives', () => {
  for(const [layoutName, layout] of Object.entries(layouts)) {
    for(const [typeName, compactType] of compactTypes) {
      for(const preventCollision of [false, true]) {
        for(const horizontalShift of [false, true]) {
          it(`${layoutName}, ${typeName} compaction, preventCollision ${preventCollision}, horizontalShift ${horizontalShift}`, () => {
            for(const [x, y] of reachable(layout, 'a')) {
              // Pushing an item sideways off a static one can ask the core for a negative place, which it refuses by throwing; both sides must then throw the same.
              expect(outcomeOf(() => applyMove(layout, 'a', x, y, settingsFor(compactType, preventCollision, horizontalShift))?.layout)).toEqual(
                outcomeOf(() => referenceMove(layout, 'a', x, y, compactType, preventCollision, horizontalShift)),
              );
            }
          });
        }
      }
    }
  }

  it('refuses to move a static item, as the core does', () => {
    expect(applyMove(layouts.withStatic, 's', 0, 0, settingsFor(ECompactType.VERTICAL, false, false))).toBeNull();
  });

  it('gives the same layout when a middle item is the one moved', () => {
    for(const [x, y] of reachable(layouts.block, 'd')) {
      const result = applyMove(layouts.block, 'd', x, y, settingsFor(ECompactType.VERTICAL, false, false));
      expect(placed(result?.layout ?? [])).toEqual(placed(referenceMove(layouts.block, 'd', x, y, ECompactType.VERTICAL, false, false)));
    }
  });
});

describe('a resize gives the layout the core compaction gives', () => {
  /** What the Vue package does for a resize: set the size, then compact. */
  function referenceResize(layout: TLayout, id: string, w: number, h: number, compactType: ECompactType): TLayout {
    const copy = cloneLayout(layout);
    const item = getLayoutItem(copy, id) as NonNullable<ReturnType<typeof getLayoutItem>>;
    item.w = w;
    item.h = h;
    return getCompactor(compactType).compact(copy, COLS, { compactType });
  }

  const sizes: [number, number][] = [[1, 1], [2, 2], [6, 3], [8, 4], [4, 1]];

  for(const [layoutName, layout] of Object.entries(layouts)) {
    for(const [typeName, compactType] of compactTypes) {
      it(`${layoutName}, ${typeName} compaction`, () => {
        for(const [w, h] of sizes) {
          const result = applyResize(layout, 'a', w, h, settingsFor(compactType, false, false));
          expect(placed(result?.layout ?? [])).toEqual(placed(referenceResize(layout, 'a', w, h, compactType)));
        }
      });
    }
  }
});
