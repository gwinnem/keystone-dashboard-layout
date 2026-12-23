import { EGridItemEvent, EGridLayoutEvent } from 'keystone-dashboard-layout-core';
import type { IGridItemCallbacks } from './grid-item-props.interface';
import type { IGridLayoutCallbacks } from './grid-layout-props.interface';

/**
 * Which core event each `GridLayout` callback prop stands for. The Vue package emits these events by name; Svelte takes callback
 * props instead, one for one, so this map is the single place that ties the two together (and what the parity tests check).
 */
export const GRID_LAYOUT_CALLBACK_EVENTS = {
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
} as const;

/** Which core event each `GridItem` callback prop stands for. */
export const GRID_ITEM_CALLBACK_EVENTS = {
  onMove: EGridItemEvent.MOVE,
  onMoved: EGridItemEvent.MOVED,
  onResize: EGridItemEvent.RESIZE,
  onResized: EGridItemEvent.RESIZED,
} as const;

/** Reports a move of one item, for the grid's callbacks and the item's own. `final` marks the end of the gesture. */
export interface IItemMoveReport {
  id: string | number;
  x: number;
  y: number;
  final: boolean;
}

/** Reports a resize of one item. `h`/`w` are grid units, `hPx`/`wPx` pixels. `final` marks the end of the gesture. */
export interface IItemResizeReport {
  id: string | number;
  h: number;
  w: number;
  hPx: number;
  wPx: number;
  final: boolean;
}

/**
 * Calls the right callback of the grid and of the item for a move. Every callback is optional and read at call time, so a prop
 * that changes at runtime is honoured; a missing one is skipped rather than throwing.
 *
 * `onMove` fires for every report; `onMoved` additionally fires when the report is `final`.
 */
export function dispatchItemMove(report: IItemMoveReport, grid: IGridLayoutCallbacks, item: IGridItemCallbacks | undefined): void {
  const { id, x, y, final } = report;
  grid.onItemMove?.(id, x, y);
  item?.onMove?.(id, x, y);
  if(final) {
    grid.onItemMoved?.(id, x, y);
    item?.onMoved?.(id, x, y);
  }
}

/** The resize counterpart of {@link dispatchItemMove}: `onResize` always, `onResized` as well when `final`. */
export function dispatchItemResize(report: IItemResizeReport, grid: IGridLayoutCallbacks, item: IGridItemCallbacks | undefined): void {
  const { id, h, w, hPx, wPx, final } = report;
  grid.onItemResize?.(id, h, w, hPx, wPx);
  item?.onResize?.(id, h, w, hPx, wPx);
  if(final) {
    grid.onItemResized?.(id, h, w, hPx, wPx);
    item?.onResized?.(id, h, w, hPx, wPx);
  }
}
