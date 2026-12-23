import { clamp, getLayoutItem } from 'keystone-dashboard-layout-core';
import type { TLayout } from 'keystone-dashboard-layout-core';
import type { TItemId } from './grid-selection';

/** Where each selected item stood when a group move began, by id. */
export type TStartPositions = ReadonlyMap<TItemId, { x: number; y: number }>;

/** How large each selected item was when a group resize began, by id. */
export type TStartSizes = ReadonlyMap<TItemId, { w: number; h: number }>;

/** The grid limits a group move or resize keeps its passengers inside. */
export interface IGroupLimits {
  /** The number of columns. */
  colNum: number;
  /** The most rows the grid may hold. Left out, there is no limit. */
  maxRows?: number;
}

/**
 * Remembers where every selected item stands, at the start of a group move. An id with no layout entry is remembered at the
 * origin, so it never produces a `NaN` later.
 */
export function captureStartPositions(layout: TLayout, ids: readonly TItemId[]): Map<TItemId, { x: number; y: number }> {
  return new Map(
    ids.map((id): [TItemId, { x: number; y: number }] => {
      const item = getLayoutItem(layout, id);
      return [id, { x: item?.x ?? 0, y: item?.y ?? 0 }];
    }),
  );
}

/** Remembers how large every selected item is, at the start of a group resize. An id with no layout entry counts as 1x1. */
export function captureStartSizes(layout: TLayout, ids: readonly TItemId[]): Map<TItemId, { w: number; h: number }> {
  return new Map(
    ids.map((id): [TItemId, { w: number; h: number }] => {
      const item = getLayoutItem(layout, id);
      return [id, { w: item?.w ?? 1, h: item?.h ?? 1 }];
    }),
  );
}

/**
 * Where the other selected items go when the dragged one (the anchor) is dropped at `(x, y)`: each keeps its offset from where it
 * started, so the group keeps its shape. A passenger stays inside the columns and between row 0 and `maxRows`. Static items and
 * items that are not draggable do not come along.
 *
 * @param layout The layout the move starts from.
 * @param anchorId The dragged item; it is the one the others follow and is never in the result.
 * @param starts Where the selected items stood when the group move began; it must hold the anchor.
 * @param x The anchor's new column.
 * @param y The anchor's new row.
 * @param limits The columns and rows the passengers must stay inside.
 * @returns The new position of every passenger that moves. Empty when the anchor is not part of the group.
 */
export function groupMovePassengers(
  layout: TLayout,
  anchorId: TItemId,
  starts: TStartPositions,
  x: number,
  y: number,
  limits: IGroupLimits,
): Map<TItemId, { x: number; y: number }> {
  const passengers = new Map<TItemId, { x: number; y: number }>();
  const anchorStart = starts.get(anchorId);
  if(!anchorStart) {
    return passengers;
  }
  const dx = x - anchorStart.x;
  const dy = y - anchorStart.y;
  starts.forEach((start, id) => {
    const item = getLayoutItem(layout, id);
    if(id === anchorId || !item || item.isStatic || item.isDraggable === false) {
      return;
    }
    passengers.set(id, {
      x: clamp(start.x + dx, 0, Math.max(0, limits.colNum - item.w)),
      y: clamp(start.y + dy, 0, Math.max(0, (limits.maxRows ?? Infinity) - item.h)),
    });
  });
  return passengers;
}

/**
 * The size the other selected items get when the resized one (the anchor) has the size `(w, h)`: each grows or shrinks by the
 * same number of cells the anchor did. A passenger keeps its own `minW`/`maxW`/`minH`/`maxH`, at least one cell, and stays inside
 * the columns to the right of it. Static items and items that are not resizable do not come along.
 *
 * @param layout The layout the resize starts from.
 * @param anchorId The resized item; it is never in the result.
 * @param starts How large the selected items were when the group resize began; it must hold the anchor.
 * @param w The anchor's new width.
 * @param h The anchor's new height.
 * @param limits The columns and rows the passengers must stay inside.
 * @returns The new size of every passenger that resizes. Empty when the anchor is not part of the group.
 */
export function groupResizePassengers(
  layout: TLayout,
  anchorId: TItemId,
  starts: TStartSizes,
  w: number,
  h: number,
  limits: IGroupLimits,
): Map<TItemId, { w: number; h: number }> {
  const passengers = new Map<TItemId, { w: number; h: number }>();
  const anchorStart = starts.get(anchorId);
  if(!anchorStart) {
    return passengers;
  }
  const dw = w - anchorStart.w;
  const dh = h - anchorStart.h;
  starts.forEach((start, id) => {
    const item = getLayoutItem(layout, id);
    if(id === anchorId || !item || item.isStatic || item.isResizable === false) {
      return;
    }
    const minW = item.minW ?? 1;
    const minH = item.minH ?? 1;
    const maxW = Math.min(item.maxW ?? Infinity, limits.colNum - item.x);
    const maxH = Math.min(item.maxH ?? Infinity, (limits.maxRows ?? Infinity) - item.y);
    passengers.set(id, {
      w: clamp(start.w + dw, minW, Math.max(minW, maxW)),
      h: clamp(start.h + dh, minH, Math.max(minH, maxH)),
    });
  });
  return passengers;
}
