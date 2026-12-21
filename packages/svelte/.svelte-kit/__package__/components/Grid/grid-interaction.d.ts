import type { IInteractEdges, TResizeHandle } from 'keystone-dashboard-layout-core';
import type { IItemGridBox, IItemPositionSettings } from './grid-item-position';
/** What the pixel to grid-unit conversions need from the grid. `maxRows` is optional; left out, the grid has no row limit. */
export interface IGridUnitSettings extends IItemPositionSettings {
    maxRows?: number;
}
/**
 * An item's pixel rectangle with its horizontal anchor named once. In left-to-right rendering `horizontal` is the `left` offset;
 * in mirrored rendering it is the `right` offset. Keeping one name lets the drag and resize maths be written once for both
 * directions.
 */
export interface IAnchoredRect {
    /** Offset from the anchored side of the container, in pixels. */
    horizontal: number;
    /** Offset from the top of the container, in pixels. */
    top: number;
    /** Width in pixels. May go negative while a pointer is dragged past the opposite edge; callers floor it. */
    width: number;
    /** Height in pixels. May go negative for the same reason. */
    height: number;
}
/** A grid-unit position. */
export interface IGridPosition {
    x: number;
    y: number;
}
/** A grid-unit size. */
export interface IGridSize {
    w: number;
    h: number;
}
/** The pixel rectangle an item occupies at its grid box, anchored for the render direction. */
export declare function boxToAnchoredRect(box: IItemGridBox, settings: IItemPositionSettings, rtl: boolean): IAnchoredRect;
/**
 * Moves a rectangle by a pointer delta. The pointer delta is in screen space, so in mirrored rendering, where the anchor is the
 * right edge, a pointer move to the right means a smaller `right` offset.
 */
export declare function dragRect(start: IAnchoredRect, dx: number, dy: number, rtl: boolean): IAnchoredRect;
/**
 * Resizes a rectangle by a pointer delta, for the edges a handle drags. Each edge is handled on its own, so the eight handles
 * (four edges, four corners) share these four rules. Only the edge that is the anchor moves the anchor: the left edge in
 * left-to-right rendering, the right edge in mirrored rendering.
 */
export declare function resizeRect(start: IAnchoredRect, edges: IInteractEdges, dx: number, dy: number, rtl: boolean): IAnchoredRect;
/** The edges one of the eight resize handles drags. */
export declare function edgesOfHandle(handle: TResizeHandle): IInteractEdges;
/** Whether the handle's drag moves the item's horizontal anchor (and so its `x`): the left edge, or the right edge when mirrored. */
export declare function movesHorizontalAnchor(edges: IInteractEdges, rtl: boolean): boolean;
/**
 * Converts a pixel offset to a grid position for an item of the given size. `x` is kept inside the columns and `y` inside zero
 * and `maxRows`, so a drag past an edge lands on the nearest valid cell.
 */
export declare function pixelsToGridPosition(horizontal: number, top: number, size: IGridSize, settings: IGridUnitSettings): IGridPosition;
/** Converts a pixel size to a size in grid units, at least one cell each way. The grid applies the min/max and column limits. */
export declare function pixelsToGridSize(width: number, height: number, settings: IItemPositionSettings): IGridSize;
/**
 * The number of rows an auto-height item needs for a measured content height: the content plus a margin, rounded up to whole
 * rows, never fewer than one. Rounds up, unlike a resize gesture, so content is never clipped.
 */
export declare function rowsForContentHeight(contentHeightPx: number, rowHeight: number, marginY: number): number;
