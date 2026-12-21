import { EGridItemEvent, EGridLayoutEvent } from 'keystone-dashboard-layout-core';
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
};
/** Which core event each `GridItem` callback prop stands for. */
export const GRID_ITEM_CALLBACK_EVENTS = {
    onMove: EGridItemEvent.MOVE,
    onMoved: EGridItemEvent.MOVED,
    onResize: EGridItemEvent.RESIZE,
    onResized: EGridItemEvent.RESIZED,
};
/**
 * Calls the right callback of the grid and of the item for a move. Every callback is optional and read at call time, so a prop
 * that changes at runtime is honoured; a missing one is skipped rather than throwing.
 *
 * `onMove` fires for every report; `onMoved` additionally fires when the report is `final`.
 */
export function dispatchItemMove(report, grid, item) {
    const { id, x, y, final } = report;
    grid.onItemMove?.(id, x, y);
    item?.onMove?.(id, x, y);
    if (final) {
        grid.onItemMoved?.(id, x, y);
        item?.onMoved?.(id, x, y);
    }
}
/** The resize counterpart of {@link dispatchItemMove}: `onResize` always, `onResized` as well when `final`. */
export function dispatchItemResize(report, grid, item) {
    const { id, h, w, hPx, wPx, final } = report;
    grid.onItemResize?.(id, h, w, hPx, wPx);
    item?.onResize?.(id, h, w, hPx, wPx);
    if (final) {
        grid.onItemResized?.(id, h, w, hPx, wPx);
        item?.onResized?.(id, h, w, hPx, wPx);
    }
}
