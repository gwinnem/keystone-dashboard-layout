import { EGridItemEvent, EGridLayoutEvent } from 'keystone-dashboard-layout-core';
import type { IGridItemCallbacks } from './grid-item-props.interface';
import type { IGridLayoutCallbacks } from './grid-layout-props.interface';
/**
 * Which core event each `GridLayout` callback prop stands for. The Vue package emits these events by name; Svelte takes callback
 * props instead, one for one, so this map is the single place that ties the two together (and what the parity tests check).
 */
export declare const GRID_LAYOUT_CALLBACK_EVENTS: {
    readonly onLayoutUpdated: EGridLayoutEvent.LAYOUT_UPDATED;
    readonly onItemMove: EGridItemEvent.MOVE;
    readonly onItemMoved: EGridItemEvent.MOVED;
    readonly onItemResize: EGridItemEvent.RESIZE;
    readonly onItemResized: EGridItemEvent.RESIZED;
    readonly onBreakpointChanged: EGridLayoutEvent.BREAKPOINT_CHANGED;
};
/** Which core event each `GridItem` callback prop stands for. */
export declare const GRID_ITEM_CALLBACK_EVENTS: {
    readonly onMove: EGridItemEvent.MOVE;
    readonly onMoved: EGridItemEvent.MOVED;
    readonly onResize: EGridItemEvent.RESIZE;
    readonly onResized: EGridItemEvent.RESIZED;
};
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
export declare function dispatchItemMove(report: IItemMoveReport, grid: IGridLayoutCallbacks, item: IGridItemCallbacks | undefined): void;
/** The resize counterpart of {@link dispatchItemMove}: `onResize` always, `onResized` as well when `final`. */
export declare function dispatchItemResize(report: IItemResizeReport, grid: IGridLayoutCallbacks, item: IGridItemCallbacks | undefined): void;
