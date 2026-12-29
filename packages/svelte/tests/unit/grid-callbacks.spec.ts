/** The callback props: each one maps to the core event with the same meaning, and a move or resize is reported to the grid's and the item's own callback. */
import { describe, expect, it, vi } from 'vitest';
import { EGridItemEvent, EGridLayoutEvent } from 'keystone-dashboard-layout-core';
import {
  GRID_ITEM_CALLBACK_EVENTS,
  GRID_LAYOUT_CALLBACK_EVENTS,
  dispatchItemMove,
  dispatchItemResize,
} from '../../src/components/Grid/grid-callbacks';

describe('callback to event mapping', () => {
  it('maps every GridLayout callback to the core event with the same meaning', () => {
    expect(GRID_LAYOUT_CALLBACK_EVENTS).toEqual({
      onLayoutUpdated: EGridLayoutEvent.LAYOUT_UPDATED,
      onItemMove: EGridItemEvent.MOVE,
      onItemMoved: EGridItemEvent.MOVED,
      onItemResize: EGridItemEvent.RESIZE,
      onItemResized: EGridItemEvent.RESIZED,
      onBreakpointChanged: EGridLayoutEvent.BREAKPOINT_CHANGED,
      onSelectionChanged: EGridLayoutEvent.SELECTION_CHANGED,
      onMaximizedItemUpdate: EGridLayoutEvent.MAXIMIZED_ITEM_UPDATE,
      onCrossGridItemDropped: EGridLayoutEvent.CROSS_GRID_ITEM_DROPPED,
      onCrossGridDropRejected: EGridLayoutEvent.CROSS_GRID_DROP_REJECTED,
      onItemDroppedFromOutside: EGridLayoutEvent.ITEM_DROPPED_FROM_OUTSIDE,
    });
  });

  it('maps every GridItem callback to the core event with the same meaning', () => {
    expect(GRID_ITEM_CALLBACK_EVENTS).toEqual({
      onMove: EGridItemEvent.MOVE,
      onMoved: EGridItemEvent.MOVED,
      onResize: EGridItemEvent.RESIZE,
      onResized: EGridItemEvent.RESIZED,
    });
  });

  it('uses the Vue event names', () => {
    expect(GRID_LAYOUT_CALLBACK_EVENTS.onLayoutUpdated).toBe('layout-updated');
    expect(GRID_LAYOUT_CALLBACK_EVENTS.onItemMove).toBe('item-move');
    expect(GRID_LAYOUT_CALLBACK_EVENTS.onItemMoved).toBe('item-moved');
    expect(GRID_LAYOUT_CALLBACK_EVENTS.onItemResize).toBe('resize');
    expect(GRID_LAYOUT_CALLBACK_EVENTS.onItemResized).toBe('resized');
    expect(GRID_LAYOUT_CALLBACK_EVENTS.onBreakpointChanged).toBe(EGridLayoutEvent.BREAKPOINT_CHANGED);
    expect(GRID_LAYOUT_CALLBACK_EVENTS.onSelectionChanged).toBe('selection-changed');
    expect(GRID_LAYOUT_CALLBACK_EVENTS.onMaximizedItemUpdate).toBe('update:maximizedItem');
    expect(GRID_LAYOUT_CALLBACK_EVENTS.onCrossGridItemDropped).toBe('cross-grid-item-dropped');
    expect(GRID_LAYOUT_CALLBACK_EVENTS.onCrossGridDropRejected).toBe('cross-grid-drop-rejected');
    expect(GRID_LAYOUT_CALLBACK_EVENTS.onItemDroppedFromOutside).toBe('item-dropped-from-outside');
  });

  it('maps each callback to a distinct event', () => {
    expect(new Set(Object.values(GRID_LAYOUT_CALLBACK_EVENTS)).size).toBe(11);
  });
});

describe('dispatchItemMove', () => {
  const makeCallbacks = () => ({ onItemMove: vi.fn(), onItemMoved: vi.fn() });
  const makeItemCallbacks = () => ({ onMove: vi.fn(), onMoved: vi.fn() });

  it('fires only the continuous callbacks during a gesture', () => {
    const grid = makeCallbacks();
    const item = makeItemCallbacks();
    dispatchItemMove({ id: 'a', x: 3, y: 4, final: false }, grid, item);
    expect(grid.onItemMove).toHaveBeenCalledWith('a', 3, 4);
    expect(item.onMove).toHaveBeenCalledWith('a', 3, 4);
    expect(grid.onItemMoved).not.toHaveBeenCalled();
    expect(item.onMoved).not.toHaveBeenCalled();
  });

  it('also fires the completed callbacks at the end of a gesture', () => {
    const grid = makeCallbacks();
    const item = makeItemCallbacks();
    dispatchItemMove({ id: 7, x: 1, y: 2, final: true }, grid, item);
    expect(grid.onItemMove).toHaveBeenCalledTimes(1);
    expect(grid.onItemMoved).toHaveBeenCalledWith(7, 1, 2);
    expect(item.onMove).toHaveBeenCalledTimes(1);
    expect(item.onMoved).toHaveBeenCalledWith(7, 1, 2);
  });

  it('never throws when callbacks are missing', () => {
    expect(() => dispatchItemMove({ id: 'a', x: 0, y: 0, final: true }, {}, undefined)).not.toThrow();
    expect(() => dispatchItemMove({ id: 'a', x: 0, y: 0, final: true }, {}, {})).not.toThrow();
  });

  it('works with only the grid callbacks or only the item callbacks', () => {
    const grid = makeCallbacks();
    dispatchItemMove({ id: 'a', x: 0, y: 0, final: true }, grid, undefined);
    expect(grid.onItemMoved).toHaveBeenCalledTimes(1);
    const item = makeItemCallbacks();
    dispatchItemMove({ id: 'a', x: 0, y: 0, final: true }, {}, item);
    expect(item.onMoved).toHaveBeenCalledTimes(1);
  });
});

describe('dispatchItemResize', () => {
  const makeCallbacks = () => ({ onItemResize: vi.fn(), onItemResized: vi.fn() });
  const makeItemCallbacks = () => ({ onResize: vi.fn(), onResized: vi.fn() });
  const report = { id: 'a', h: 2, w: 3, hPx: 210, wPx: 290 };

  it('fires only the continuous callbacks during a gesture', () => {
    const grid = makeCallbacks();
    const item = makeItemCallbacks();
    dispatchItemResize({ ...report, final: false }, grid, item);
    expect(grid.onItemResize).toHaveBeenCalledWith('a', 2, 3, 210, 290);
    expect(item.onResize).toHaveBeenCalledWith('a', 2, 3, 210, 290);
    expect(grid.onItemResized).not.toHaveBeenCalled();
    expect(item.onResized).not.toHaveBeenCalled();
  });

  it('also fires the completed callbacks at the end of a gesture', () => {
    const grid = makeCallbacks();
    const item = makeItemCallbacks();
    dispatchItemResize({ ...report, final: true }, grid, item);
    expect(grid.onItemResized).toHaveBeenCalledWith('a', 2, 3, 210, 290);
    expect(item.onResized).toHaveBeenCalledWith('a', 2, 3, 210, 290);
    expect(grid.onItemResize).toHaveBeenCalledTimes(1);
    expect(item.onResize).toHaveBeenCalledTimes(1);
  });

  it('never throws when callbacks are missing', () => {
    expect(() => dispatchItemResize({ ...report, final: true }, {}, undefined)).not.toThrow();
    expect(() => dispatchItemResize({ ...report, final: true }, {}, {})).not.toThrow();
  });

  it('works with only the grid callbacks or only the item callbacks', () => {
    const grid = makeCallbacks();
    dispatchItemResize({ ...report, final: true }, grid, undefined);
    expect(grid.onItemResized).toHaveBeenCalledTimes(1);
    const item = makeItemCallbacks();
    dispatchItemResize({ ...report, final: true }, {}, item);
    expect(item.onResized).toHaveBeenCalledTimes(1);
  });
});
