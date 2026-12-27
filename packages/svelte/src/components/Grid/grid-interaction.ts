import { calcColWidth, clamp, RESIZE_EDGE_MAP } from 'keystone-dashboard-layout-core';
import type { IInteractEdges, TResizeHandle } from 'keystone-dashboard-layout-core';
import type { IItemGridBox, IItemPositionSettings } from './grid-item-position';
import { calcItemPixelBox } from './grid-item-position';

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

/** The distance between two column (or row) origins: the cell size plus the gap. Zero or negative before the grid is measured. */
function pitch(cellSize: number, gap: number): number {
  return cellSize + gap;
}

/** The pixel rectangle an item occupies at its grid box, anchored for the render direction. */
export function boxToAnchoredRect(box: IItemGridBox, settings: IItemPositionSettings, rtl: boolean): IAnchoredRect {
  const pixel = calcItemPixelBox(box, settings, rtl);
  return { horizontal: (rtl ? pixel.right : pixel.left) as number, top: pixel.top, width: pixel.width, height: pixel.height };
}

/**
 * Moves a rectangle by a pointer delta. The pointer delta is in screen space, so in mirrored rendering, where the anchor is the
 * right edge, a pointer move to the right means a smaller `right` offset.
 */
export function dragRect(start: IAnchoredRect, dx: number, dy: number, rtl: boolean): IAnchoredRect {
  return { ...start, horizontal: rtl ? start.horizontal - dx : start.horizontal + dx, top: start.top + dy };
}

/**
 * Keeps a dragged rectangle inside the container (`isBounded`): its anchored side and its top never go below 0, and its far sides
 * never go past the container's width and height. A rectangle larger than the container stays at 0 rather than going negative.
 * Works for both directions, since `horizontal` is the offset from whichever side is the anchor.
 */
export function boundRect(rect: IAnchoredRect, containerWidth: number, containerHeight: number): IAnchoredRect {
  return {
    ...rect,
    horizontal: clamp(rect.horizontal, 0, Math.max(0, containerWidth - rect.width)),
    top: clamp(rect.top, 0, Math.max(0, containerHeight - rect.height)),
  };
}

/**
 * Resizes a rectangle by a pointer delta, for the edges a handle drags. Each edge is handled on its own, so the eight handles
 * (four edges, four corners) share these four rules. Only the edge that is the anchor moves the anchor: the left edge in
 * left-to-right rendering, the right edge in mirrored rendering.
 */
export function resizeRect(start: IAnchoredRect, edges: IInteractEdges, dx: number, dy: number, rtl: boolean): IAnchoredRect {
  const next = { ...start };
  if(edges.right) {
    next.width = start.width + dx;
    if(rtl) {
      next.horizontal = start.horizontal - dx;
    }
  }
  if(edges.left) {
    next.width = start.width - dx;
    if(!rtl) {
      next.horizontal = start.horizontal + dx;
    }
  }
  if(edges.bottom) {
    next.height = start.height + dy;
  }
  if(edges.top) {
    next.height = start.height - dy;
    next.top = start.top + dy;
  }
  return next;
}

/**
 * Keeps the width to height ratio the item had when the resize began (`preserveAspectRatio`). The dimension the gesture does not
 * drive is derived from the one it does: a horizontal-only edge sets the height, a vertical-only edge sets the width, and a corner
 * sets the height from the width and, when the top edge is part of it, moves `top` by the height change so the bottom edge stays
 * put. A start rectangle with no height or no width has no ratio, so the rectangle is returned as it is, as it is for a gesture
 * that drives no edge.
 */
export function keepAspectRatio(rect: IAnchoredRect, start: IAnchoredRect, edges: IInteractEdges): IAnchoredRect {
  if(!(start.height > 0)) {
    return rect;
  }
  const ratio = start.width / start.height;
  if(!(ratio > 0)) {
    return rect;
  }
  const drivesWidth = edges.left || edges.right;
  const drivesHeight = edges.top || edges.bottom;
  if(drivesWidth && drivesHeight) {
    const height = rect.width / ratio;
    return { ...rect, height, top: edges.top ? start.top + (start.height - height) : rect.top };
  }
  if(drivesWidth) {
    return { ...rect, height: rect.width / ratio };
  }
  if(drivesHeight) {
    return { ...rect, width: rect.height * ratio };
  }
  return rect;
}

/** The edges one of the eight resize handles drags. */
export function edgesOfHandle(handle: TResizeHandle): IInteractEdges {
  return RESIZE_EDGE_MAP[handle];
}

/** Whether the handle's drag moves the item's horizontal anchor (and so its `x`): the left edge, or the right edge when mirrored. */
export function movesHorizontalAnchor(edges: IInteractEdges, rtl: boolean): boolean {
  return rtl ? edges.right : edges.left;
}

/**
 * The distance from one column's left edge to the next, or `0` while the container has no usable width. The core `calcColWidth`
 * throws for a container narrower than one pixel, which is what an unmeasured grid reports, so that case is answered here.
 */
function columnPitch(settings: IItemPositionSettings): number {
  if(settings.containerWidth < 1) {
    return 0;
  }
  return pitch(calcColWidth(settings.containerWidth, settings.margin[0], settings.colNum), settings.margin[0]);
}

/**
 * Converts a pixel offset to a grid position for an item of the given size. `x` is kept inside the columns and `y` inside zero
 * and `maxRows`, so a drag past an edge lands on the nearest valid cell.
 */
export function pixelsToGridPosition(horizontal: number, top: number, size: IGridSize, settings: IGridUnitSettings): IGridPosition {
  const colPitch = columnPitch(settings);
  const rawX = colPitch > 0 ? Math.round((horizontal - settings.margin[0]) / colPitch) : 0;
  const rawY = Math.round((top - settings.margin[1]) / pitch(settings.rowHeight, settings.margin[1]));
  const maxRows = settings.maxRows ?? Infinity;
  return {
    x: clamp(rawX, 0, Math.max(0, settings.colNum - size.w)),
    y: clamp(rawY, 0, Math.max(0, maxRows - size.h)),
  };
}

/** Converts a pixel size to a size in grid units, at least one cell each way. The grid applies the min/max and column limits. */
export function pixelsToGridSize(width: number, height: number, settings: IItemPositionSettings): IGridSize {
  const colPitch = columnPitch(settings);
  const w = colPitch > 0 ? Math.round((width + settings.margin[0]) / colPitch) : 1;
  const h = Math.round((height + settings.margin[1]) / pitch(settings.rowHeight, settings.margin[1]));
  return { w: Math.max(1, w), h: Math.max(1, h) };
}

/**
 * The number of rows an auto-height item needs for a measured content height: the content plus a margin, rounded up to whole
 * rows, never fewer than one. Rounds up, unlike a resize gesture, so content is never clipped.
 */
export function rowsForContentHeight(contentHeightPx: number, rowHeight: number, marginY: number): number {
  return Math.max(1, Math.ceil((contentHeightPx + marginY) / pitch(rowHeight, marginY)));
}
