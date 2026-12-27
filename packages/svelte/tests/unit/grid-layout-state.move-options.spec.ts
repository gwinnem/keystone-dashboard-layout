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

import { applyMove, applyResize } from '../../src/components/Grid/grid-layout-state';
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

  it('is ignored by a resize', () => {
    const compactor = recordingCompactor();
    applyResize(layoutOf(), 'a', 3, 3, settingsOf({ compactor, minPositions: starts }));
    expect(compactor.compact.mock.calls[0][2].minPositions).toBeUndefined();
  });
});
