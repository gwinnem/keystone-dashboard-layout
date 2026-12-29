/**
 * The options of a move that the core decides: `horizontalShift` and the `restoreOnDrag` floor (`minPositions`), what `applyMove` hands to
 * the core move and compaction, and how the grid compacts while a drag with a floor runs.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ECompactType } from 'keystone-dashboard-layout-core';
import type { ICompactor, ILayoutItem, TLayout } from 'keystone-dashboard-layout-core';

/** `moveElement` is replaced by a spy that calls the real one, so the arguments `applyMove` passes can be read. */
const spies = vi.hoisted(() => ({ moveElement: vi.fn() }));

vi.mock('keystone-dashboard-layout-core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('keystone-dashboard-layout-core')>();
  spies.moveElement.mockImplementation(actual.moveElement);
  return { ...actual, moveElement: spies.moveElement };
});

import { applyMove, applyResize, compactToLayout } from '../../src/components/Grid/grid-layout-state';
import type { IGridOperationSettings } from '../../src/components/Grid/grid-layout-state';

const layoutOf = (): TLayout => [
  { i: 'a', x: 0, y: 0, w: 2, h: 2 },
  { i: 'b', x: 2, y: 0, w: 2, h: 2 },
  { i: 'c', x: 0, y: 2, w: 2, h: 2 },
];

/** A compactor that changes nothing and records what it was asked to do. */
function recordingCompactor(): ICompactor & { compact: ReturnType<typeof vi.fn> } {
  return { compact: vi.fn((layout: TLayout) => layout) } as unknown as ICompactor & { compact: ReturnType<typeof vi.fn> };
}

const settingsOf = (extra: Partial<IGridOperationSettings> = {}): IGridOperationSettings => ({
  colNum: 12,
  rowHeight: 150,
  margin: [10, 10],
  containerWidth: 1210,
  preventCollision: false,
  compactType: ECompactType.VERTICAL,
  compactor: null,
  ...extra,
});

beforeEach(() => {
  spies.moveElement.mockClear();
});

describe('applyMove: horizontalShift', () => {
  it('moves without a horizontal shift by default', () => {
    applyMove(layoutOf(), 'a', 1, 0, settingsOf());
    expect(spies.moveElement).toHaveBeenCalledTimes(1);
    expect(spies.moveElement.mock.calls[0][5]).toBe(false);
  });

  it('hands the shift to the collision handling when it is on', () => {
    applyMove(layoutOf(), 'a', 1, 0, settingsOf({ horizontalShift: true }));
    expect(spies.moveElement.mock.calls[0][5]).toBe(true);
  });

  it('treats an explicit false like a left-out value', () => {
    applyMove(layoutOf(), 'a', 1, 0, settingsOf({ horizontalShift: false }));
    expect(spies.moveElement.mock.calls[0][5]).toBe(false);
  });

  it('does not change the input layout', () => {
    const layout = layoutOf();
    const snapshot = JSON.stringify(layout);
    applyMove(layout, 'a', 1, 0, settingsOf({ horizontalShift: true }));
    expect(JSON.stringify(layout)).toBe(snapshot);
  });
});

describe('applyMove: a static entry moved through an isStatic: false override', () => {
  /** What the compactor was given for `a`, which is the only entry marked static in the layout the test passes. */
  const staticAWhenCompacted = (extra: Partial<IGridOperationSettings> = {}): boolean | undefined => {
    let seen: boolean | undefined;
    const compactor = recordingCompactor();
    compactor.compact.mockImplementation((layout: TLayout) => {
      seen = layout.find(entry => entry.i === 'a')?.isStatic;
      return layout;
    });
    const layout = layoutOf();
    layout[0].isStatic = true;
    applyMove(layout, 'a', 4, 0, settingsOf({ compactor, ...extra }), { isStatic: false });
    return seen;
  };

  it('is static again when the compaction runs, so it stays an anchor there', () => {
    expect(staticAWhenCompacted()).toBe(true);
  });

  it('is static when the compaction runs with starting positions as well', () => {
    expect(staticAWhenCompacted({ minPositions: { a: { x: 0, y: 0 } } })).toBe(true);
  });

  it('is still marked static in the layout that comes back', () => {
    const layout = layoutOf();
    layout[0].isStatic = true;
    const result = applyMove(layout, 'a', 4, 0, settingsOf(), { isStatic: false });
    expect(result?.item).toMatchObject({ x: 4, y: 0, isStatic: true });
  });
});

describe('compactToLayout: the drag floor', () => {
  /** `a` dragged away to column 6, `b` still on row 2 where it began: without a floor the compaction lifts `b` into the gap. */
  const stack = (): TLayout => [
    { i: 'a', x: 6, y: 0, w: 2, h: 2 },
    { i: 'b', x: 0, y: 2, w: 2, h: 2 },
  ];
  const floor = { minPositions: { a: { x: 0, y: 0 }, b: { x: 0, y: 2 } }, anchorId: 'a' };
  const yOf = (layout: TLayout, id: string): number | undefined => layout.find(entry => entry.i === id)?.y;

  it('lifts an item into a gap without a floor', () => {
    expect(yOf(compactToLayout(stack(), 12, ECompactType.VERTICAL, null), 'b')).toBe(0);
  });

  it('does not lift an item above where it began with a floor', () => {
    expect(yOf(compactToLayout(stack(), 12, ECompactType.VERTICAL, null, floor), 'b')).toBe(2);
  });

  it('holds the dragged item where it is, so it is not pulled up either', () => {
    const dropped: TLayout = [
      { i: 'a', x: 6, y: 3, w: 2, h: 2 },
      { i: 'b', x: 0, y: 2, w: 2, h: 2 },
    ];
    expect(yOf(compactToLayout(dropped, 12, ECompactType.VERTICAL, null), 'a')).toBe(0);
    expect(yOf(compactToLayout(dropped, 12, ECompactType.VERTICAL, null, floor), 'a')).toBe(3);
  });

  it('leaves no isStatic key on a dragged item that never had one', () => {
    const result = compactToLayout(stack(), 12, ECompactType.VERTICAL, null, floor);
    expect(Object.hasOwn(result.find(entry => entry.i === 'a') as ILayoutItem, 'isStatic')).toBe(false);
    expect(result.some(entry => Object.hasOwn(entry, 'isStatic'))).toBe(false);
  });

  it('gives the dragged item back the isStatic value it had', () => {
    const layout = stack();
    layout[0].isStatic = false;
    expect(compactToLayout(layout, 12, ECompactType.VERTICAL, null, floor).find(entry => entry.i === 'a')?.isStatic).toBe(false);
  });

  it('gives the compactor the starting positions and a marked dragged item', () => {
    let seenA: boolean | undefined;
    const compactor = recordingCompactor();
    compactor.compact.mockImplementation((layout: TLayout) => {
      seenA = layout.find(entry => entry.i === 'a')?.isStatic;
      return layout;
    });
    compactToLayout(stack(), 12, ECompactType.VERTICAL, compactor, floor);
    expect(compactor.compact.mock.calls[0][2].minPositions).toEqual(floor.minPositions);
    expect(seenA).toBe(true);
  });

  it('gives the compactor no starting positions and no mark without a floor', () => {
    let seenA: boolean | undefined = true;
    const compactor = recordingCompactor();
    compactor.compact.mockImplementation((layout: TLayout) => {
      seenA = layout.find(entry => entry.i === 'a')?.isStatic;
      return layout;
    });
    compactToLayout(stack(), 12, ECompactType.VERTICAL, compactor);
    expect(compactor.compact.mock.calls[0][2].minPositions).toBeUndefined();
    expect(seenA).toBeUndefined();
  });

  it('does not change the input layout', () => {
    const layout = stack();
    const snapshot = JSON.stringify(layout);
    compactToLayout(layout, 12, ECompactType.VERTICAL, null, floor);
    expect(JSON.stringify(layout)).toBe(snapshot);
  });

  it('copes with a floor for an item the layout does not have', () => {
    const result = compactToLayout(stack(), 12, ECompactType.VERTICAL, null, { ...floor, anchorId: 'missing' });
    expect(result).toHaveLength(2);
    expect(yOf(result, 'b')).toBe(2);
  });
});

describe('applyMove: restoreOnDrag (minPositions)', () => {
  const starts = { a: { x: 0, y: 0 }, b: { x: 2, y: 0 }, c: { x: 0, y: 2 } };

  it('gives the compactor no starting positions by default', () => {
    const compactor = recordingCompactor();
    applyMove(layoutOf(), 'a', 4, 0, settingsOf({ compactor }));
    expect(compactor.compact.mock.calls[0][2].minPositions).toBeUndefined();
  });

  it('gives the compactor the starting positions and holds the dragged item as an anchor', () => {
    let draggedWasStatic: boolean | undefined;
    const compactor = recordingCompactor();
    compactor.compact.mockImplementation((layout: TLayout) => {
      draggedWasStatic = layout.find(entry => entry.i === 'a')?.isStatic;
      return layout;
    });
    applyMove(layoutOf(), 'a', 4, 0, settingsOf({ compactor, minPositions: starts }));
    expect(compactor.compact.mock.calls[0][2].minPositions).toEqual(starts);
    expect(draggedWasStatic).toBe(true);
  });

  it('leaves no static mark on the dragged item afterwards', () => {
    const compactor = recordingCompactor();
    const result = applyMove(layoutOf(), 'a', 4, 0, settingsOf({ compactor, minPositions: starts })) as { layout: TLayout; item: ILayoutItem };
    expect('isStatic' in result.item).toBe(false);
    expect(result.layout.every(entry => entry.isStatic === undefined)).toBe(true);
  });

  it('puts back an explicit isStatic: false the entry had', () => {
    const compactor = recordingCompactor();
    const layout = layoutOf();
    layout[0].isStatic = false;
    const result = applyMove(layout, 'a', 4, 0, settingsOf({ compactor, minPositions: starts })) as { layout: TLayout; item: ILayoutItem };
    expect(result.item.isStatic).toBe(false);
  });

  it('keeps a static override working with the anchor mark', () => {
    const compactor = recordingCompactor();
    const layout = layoutOf();
    layout[0].isStatic = true;
    const result = applyMove(layout, 'a', 4, 0, settingsOf({ compactor, minPositions: starts }), { isStatic: false });
    expect(result).not.toBeNull();
    expect(result?.item.isStatic).toBe(true);
  });

  it('moves the item to the requested cell', () => {
    const result = applyMove(layoutOf(), 'a', 4, 0, settingsOf({ minPositions: starts }));
    expect(result?.item).toMatchObject({ x: 4, y: 0 });
  });

  it('does not let a vertical compaction lift an item above where it started', () => {
    // `c` started on row 2. With `a` dragged away the compaction would pull `c` up to row 0 without the floor.
    const withFloor = applyMove(layoutOf(), 'a', 6, 0, settingsOf({ minPositions: starts }));
    const without = applyMove(layoutOf(), 'a', 6, 0, settingsOf());
    expect(without?.layout.find(entry => entry.i === 'c')?.y).toBe(0);
    expect(withFloor?.layout.find(entry => entry.i === 'c')?.y).toBe(2);
  });

  it('does not anchor the dragged item when there are no starting positions', () => {
    // Dropped on row 3 with nothing above it, the item is compacted up to row 0. An anchor would leave it on row 3.
    const result = applyMove(layoutOf(), 'a', 6, 3, settingsOf());
    expect(result?.item).toMatchObject({ x: 6, y: 0 });
  });

  it('gives the compactor an unmarked dragged item when there are no starting positions', () => {
    let draggedWasStatic: boolean | undefined = true;
    const compactor = recordingCompactor();
    compactor.compact.mockImplementation((layout: TLayout) => {
      draggedWasStatic = layout.find(entry => entry.i === 'a')?.isStatic;
      return layout;
    });
    applyMove(layoutOf(), 'a', 6, 3, settingsOf({ compactor }));
    expect(draggedWasStatic).toBeUndefined();
  });

  describe('with a compactor that returns copies of the items', () => {
    /** The copies keep the anchor mark, so the layout that comes back must have its own value put back by `applyMove`. */
    const copyingCompactor = (): ICompactor => ({ compact: (layout: TLayout) => layout.map(entry => ({ ...entry })) }) as unknown as ICompactor;

    it('leaves no isStatic key on an entry that never had one', () => {
      const result = applyMove(layoutOf(), 'a', 4, 0, settingsOf({ compactor: copyingCompactor(), minPositions: starts }));
      expect(Object.hasOwn(result?.item as ILayoutItem, 'isStatic')).toBe(false);
      expect(result?.layout.some(entry => Object.hasOwn(entry, 'isStatic'))).toBe(false);
    });

    it('puts back isStatic: false', () => {
      const layout = layoutOf();
      layout[0].isStatic = false;
      const result = applyMove(layout, 'a', 4, 0, settingsOf({ compactor: copyingCompactor(), minPositions: starts }));
      expect(result?.item.isStatic).toBe(false);
      expect(result?.layout.find(entry => entry.i === 'a')?.isStatic).toBe(false);
    });

    it('puts back isStatic: true for a static entry moved through an override', () => {
      const layout = layoutOf();
      layout[0].isStatic = true;
      const result = applyMove(layout, 'a', 4, 0, settingsOf({ compactor: copyingCompactor(), minPositions: starts }), { isStatic: false });
      expect(result?.item.isStatic).toBe(true);
    });

    it('writes nothing to the item of the input layout', () => {
      const layout = layoutOf();
      const snapshot = JSON.stringify(layout);
      applyMove(layout, 'a', 4, 0, settingsOf({ compactor: copyingCompactor(), minPositions: starts }));
      expect(JSON.stringify(layout)).toBe(snapshot);
    });
  });

  it('is ignored by a resize', () => {
    const compactor = recordingCompactor();
    applyResize(layoutOf(), 'a', 3, 3, settingsOf({ compactor, minPositions: starts }));
    expect(compactor.compact.mock.calls[0][2].minPositions).toBeUndefined();
  });
});
