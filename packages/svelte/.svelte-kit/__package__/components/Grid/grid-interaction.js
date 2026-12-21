import { calcColWidth, clamp, RESIZE_EDGE_MAP } from 'keystone-dashboard-layout-core';
import { calcItemPixelBox } from './grid-item-position';
/** The distance between two column (or row) origins: the cell size plus the gap. Zero or negative before the grid is measured. */
function pitch(cellSize, gap) {
    return cellSize + gap;
}
/** The pixel rectangle an item occupies at its grid box, anchored for the render direction. */
export function boxToAnchoredRect(box, settings, rtl) {
    const pixel = calcItemPixelBox(box, settings, rtl);
    return { horizontal: (rtl ? pixel.right : pixel.left), top: pixel.top, width: pixel.width, height: pixel.height };
}
/**
 * Moves a rectangle by a pointer delta. The pointer delta is in screen space, so in mirrored rendering, where the anchor is the
 * right edge, a pointer move to the right means a smaller `right` offset.
 */
export function dragRect(start, dx, dy, rtl) {
    return { ...start, horizontal: rtl ? start.horizontal - dx : start.horizontal + dx, top: start.top + dy };
}
/**
 * Resizes a rectangle by a pointer delta, for the edges a handle drags. Each edge is handled on its own, so the eight handles
 * (four edges, four corners) share these four rules. Only the edge that is the anchor moves the anchor: the left edge in
 * left-to-right rendering, the right edge in mirrored rendering.
 */
export function resizeRect(start, edges, dx, dy, rtl) {
    const next = { ...start };
    if (edges.right) {
        next.width = start.width + dx;
        if (rtl) {
            next.horizontal = start.horizontal - dx;
        }
    }
    if (edges.left) {
        next.width = start.width - dx;
        if (!rtl) {
            next.horizontal = start.horizontal + dx;
        }
    }
    if (edges.bottom) {
        next.height = start.height + dy;
    }
    if (edges.top) {
        next.height = start.height - dy;
        next.top = start.top + dy;
    }
    return next;
}
/** The edges one of the eight resize handles drags. */
export function edgesOfHandle(handle) {
    return RESIZE_EDGE_MAP[handle];
}
/** Whether the handle's drag moves the item's horizontal anchor (and so its `x`): the left edge, or the right edge when mirrored. */
export function movesHorizontalAnchor(edges, rtl) {
    return rtl ? edges.right : edges.left;
}
/**
 * Converts a pixel offset to a grid position for an item of the given size. `x` is kept inside the columns and `y` inside zero
 * and `maxRows`, so a drag past an edge lands on the nearest valid cell.
 */
export function pixelsToGridPosition(horizontal, top, size, settings) {
    const colWidth = calcColWidth(settings.containerWidth, settings.margin[0], settings.colNum);
    const colPitch = pitch(colWidth, settings.margin[0]);
    const rawX = colPitch > 0 ? Math.round((horizontal - settings.margin[0]) / colPitch) : 0;
    const rawY = Math.round((top - settings.margin[1]) / pitch(settings.rowHeight, settings.margin[1]));
    const maxRows = settings.maxRows ?? Infinity;
    return {
        x: clamp(rawX, 0, Math.max(0, settings.colNum - size.w)),
        y: clamp(rawY, 0, Math.max(0, maxRows - size.h)),
    };
}
/** Converts a pixel size to a size in grid units, at least one cell each way. The grid applies the min/max and column limits. */
export function pixelsToGridSize(width, height, settings) {
    const colWidth = calcColWidth(settings.containerWidth, settings.margin[0], settings.colNum);
    const colPitch = pitch(colWidth, settings.margin[0]);
    const w = colPitch > 0 ? Math.round((width + settings.margin[0]) / colPitch) : 1;
    const h = Math.round((height + settings.margin[1]) / pitch(settings.rowHeight, settings.margin[1]));
    return { w: Math.max(1, w), h: Math.max(1, h) };
}
/**
 * The number of rows an auto-height item needs for a measured content height: the content plus a margin, rounded up to whole
 * rows, never fewer than one. Rounds up, unlike a resize gesture, so content is never clipped.
 */
export function rowsForContentHeight(contentHeightPx, rowHeight, marginY) {
    return Math.max(1, Math.ceil((contentHeightPx + marginY) / pitch(rowHeight, marginY)));
}
