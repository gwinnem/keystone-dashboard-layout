/** The pixel geometry of a drag and a resize: the free rectangle, bounding, grid cells from pixels, handle edges, aspect ratio and the right to left cases. */
import { describe, expect, it } from 'vitest';
import {
  boundRect,
  boxToAnchoredRect,
  dragRect,
  edgesOfHandle,
  keepAspectRatio,
  movesHorizontalAnchor,
  pixelsToGridPosition,
  pixelsToGridSize,
  resizeRect,
  rowsForContentHeight,
} from '../../src/components/Grid/grid-interaction';
import type { IAnchoredRect, IGridUnitSettings } from '../../src/components/Grid/grid-interaction';

/** 12 columns in 1210px with 10px gaps: the column width is exactly 90, so the column pitch is 100 and the row pitch 160. */
const settings: IGridUnitSettings = { colNum: 12, rowHeight: 150, margin: [10, 10], containerWidth: 1210 };

const start: IAnchoredRect = { horizontal: 100, top: 100, width: 200, height: 200 };

describe('keepAspectRatio', () => {
  /** A 200 by 100 item, so the ratio is 2. */
  const wide: IAnchoredRect = { horizontal: 100, top: 100, width: 200, height: 100 };
  const none = { left: false, right: false, top: false, bottom: false };

  it('derives the height from the width for a right edge', () => {
    const free: IAnchoredRect = { ...wide, width: 300 };
    expect(keepAspectRatio(free, wide, { ...none, right: true })).toEqual({ ...free, height: 150 });
  });

  it('derives the height from the width for a left edge', () => {
    const free: IAnchoredRect = { ...wide, horizontal: 50, width: 250 };
    expect(keepAspectRatio(free, wide, { ...none, left: true })).toEqual({ ...free, height: 125 });
  });

  it('derives the width from the height for a bottom edge', () => {
    const free: IAnchoredRect = { ...wide, height: 150 };
    expect(keepAspectRatio(free, wide, { ...none, bottom: true })).toEqual({ ...free, width: 300 });
  });

  it('derives the width from the height for a top edge', () => {
    const free: IAnchoredRect = { ...wide, top: 50, height: 150 };
    expect(keepAspectRatio(free, wide, { ...none, top: true })).toEqual({ ...free, width: 300 });
  });

  it('lets the width drive a corner and keeps the top where it was for a bottom corner', () => {
    const free: IAnchoredRect = { ...wide, width: 400, height: 90 };
    expect(keepAspectRatio(free, wide, { ...none, right: true, bottom: true })).toEqual({ ...free, height: 200 });
  });

  it('moves the top by the height change for a top corner so the bottom edge stays put', () => {
    const free: IAnchoredRect = { horizontal: 100, top: 90, width: 400, height: 110 };
    const result = keepAspectRatio(free, wide, { ...none, right: true, top: true });
    expect(result.height).toBe(200);
    expect(result.top).toBe(0);
    expect(result.top + result.height).toBe(wide.top + wide.height);
  });

  it('shrinks a corner the same way', () => {
    const free: IAnchoredRect = { ...wide, width: 100 };
    const result = keepAspectRatio(free, wide, { ...none, left: true, top: true });
    expect(result.height).toBe(50);
    expect(result.top).toBe(150);
  });

  it('returns the rectangle unchanged when no edge is driven', () => {
    const free: IAnchoredRect = { ...wide, width: 300 };
    expect(keepAspectRatio(free, wide, none)).toBe(free);
  });

  it('returns the rectangle unchanged when the start has no height', () => {
    const free: IAnchoredRect = { ...wide, width: 300 };
    expect(keepAspectRatio(free, { ...wide, height: 0 }, { ...none, right: true })).toBe(free);
  });

  it('returns the rectangle unchanged when the start has no width', () => {
    const free: IAnchoredRect = { ...wide, height: 300 };
    expect(keepAspectRatio(free, { ...wide, width: 0 }, { ...none, bottom: true })).toBe(free);
  });

  it('returns the rectangle unchanged when the start height is negative', () => {
    const free: IAnchoredRect = { ...wide, width: 300 };
    expect(keepAspectRatio(free, { ...wide, height: -5 }, { ...none, right: true })).toBe(free);
  });

  it('does not change the input rectangles', () => {
    const free: IAnchoredRect = { ...wide, width: 300 };
    const snapshot = { ...free };
    keepAspectRatio(free, wide, { ...none, right: true });
    expect(free).toEqual(snapshot);
    expect(wide).toEqual({ horizontal: 100, top: 100, width: 200, height: 100 });
  });
});

describe('boxToAnchoredRect', () => {
  it('gives the pixel rectangle of a grid box, anchored on the left', () => {
    expect(boxToAnchoredRect({ x: 2, y: 1, w: 3, h: 2 }, settings, false)).toEqual({ horizontal: 210, top: 170, width: 290, height: 310 });
  });

  it('anchors on the right when mirrored, with the same offset', () => {
    expect(boxToAnchoredRect({ x: 2, y: 1, w: 3, h: 2 }, settings, true)).toEqual({ horizontal: 210, top: 170, width: 290, height: 310 });
  });

  it('places the first cell one margin in', () => {
    expect(boxToAnchoredRect({ x: 0, y: 0, w: 1, h: 1 }, settings, false)).toEqual({ horizontal: 10, top: 10, width: 90, height: 150 });
  });
});

describe('dragRect', () => {
  it('moves by the pointer delta', () => {
    expect(dragRect(start, 20, -10, false)).toEqual({ horizontal: 120, top: 90, width: 200, height: 200 });
  });

  it('moves the right anchor the opposite way when mirrored', () => {
    expect(dragRect(start, 20, -10, true)).toEqual({ horizontal: 80, top: 90, width: 200, height: 200 });
  });

  it('does not change the size, and does not mutate the start', () => {
    const result = dragRect(start, 5, 5, false);
    expect(result.width).toBe(200);
    expect(result.height).toBe(200);
    expect(start).toEqual({ horizontal: 100, top: 100, width: 200, height: 200 });
  });

  it('is a no-op for a zero delta', () => {
    expect(dragRect(start, 0, 0, false)).toEqual(start);
    expect(dragRect(start, 0, 0, true)).toEqual(start);
  });
});

describe('boundRect', () => {
  it('leaves a rectangle that is inside the container alone', () => {
    expect(boundRect(start, 1000, 800)).toEqual(start);
  });

  it('stops at the near edges, never below 0', () => {
    expect(boundRect({ ...start, horizontal: -40, top: -1 }, 1000, 800)).toEqual({ horizontal: 0, top: 0, width: 200, height: 200 });
  });

  it('stops where the far sides meet the container', () => {
    expect(boundRect({ ...start, horizontal: 900, top: 700 }, 1000, 800)).toEqual({ horizontal: 800, top: 600, width: 200, height: 200 });
  });

  it('allows a rectangle that touches the far sides exactly', () => {
    expect(boundRect({ ...start, horizontal: 800, top: 600 }, 1000, 800)).toEqual({ horizontal: 800, top: 600, width: 200, height: 200 });
  });

  it('pins a rectangle larger than the container to 0 instead of going negative', () => {
    expect(boundRect({ horizontal: 50, top: 50, width: 300, height: 300 }, 200, 100)).toEqual({ horizontal: 0, top: 0, width: 300, height: 300 });
  });

  it('keeps the size, and does not mutate the input', () => {
    const input = { ...start, horizontal: 5000, top: 5000 };
    const result = boundRect(input, 1000, 800);
    expect(result.width).toBe(200);
    expect(result.height).toBe(200);
    expect(input.horizontal).toBe(5000);
  });

  it('bounds each axis on its own', () => {
    expect(boundRect({ ...start, horizontal: 900, top: 100 }, 1000, 800)).toEqual({ horizontal: 800, top: 100, width: 200, height: 200 });
    expect(boundRect({ ...start, horizontal: 100, top: 900 }, 1000, 800)).toEqual({ horizontal: 100, top: 600, width: 200, height: 200 });
  });
});

describe('resizeRect', () => {
  const edges = (handle: Parameters<typeof edgesOfHandle>[0]): ReturnType<typeof edgesOfHandle> => edgesOfHandle(handle);

  it('grows from the right edge without moving the left anchor', () => {
    expect(resizeRect(start, edges('e'), 30, 99, false)).toEqual({ horizontal: 100, top: 100, width: 230, height: 200 });
  });

  it('moves the right anchor with the right edge when mirrored', () => {
    expect(resizeRect(start, edges('e'), 30, 99, true)).toEqual({ horizontal: 70, top: 100, width: 230, height: 200 });
  });

  it('shrinks from the left edge and moves the left anchor', () => {
    expect(resizeRect(start, edges('w'), 30, 99, false)).toEqual({ horizontal: 130, top: 100, width: 170, height: 200 });
  });

  it('leaves the right anchor alone for the left edge when mirrored', () => {
    expect(resizeRect(start, edges('w'), 30, 99, true)).toEqual({ horizontal: 100, top: 100, width: 170, height: 200 });
  });

  it('grows from the bottom edge', () => {
    expect(resizeRect(start, edges('s'), 99, 20, false)).toEqual({ horizontal: 100, top: 100, width: 200, height: 220 });
  });

  it('shrinks from the top edge and moves the top', () => {
    expect(resizeRect(start, edges('n'), 99, 20, false)).toEqual({ horizontal: 100, top: 120, width: 200, height: 180 });
  });

  it('resizes both ways from a corner', () => {
    expect(resizeRect(start, edges('se'), 10, 5, false)).toEqual({ horizontal: 100, top: 100, width: 210, height: 205 });
    expect(resizeRect(start, edges('nw'), 10, 10, false)).toEqual({ horizontal: 110, top: 110, width: 190, height: 190 });
    expect(resizeRect(start, edges('ne'), 10, 10, false)).toEqual({ horizontal: 100, top: 110, width: 210, height: 190 });
    expect(resizeRect(start, edges('sw'), 10, 10, false)).toEqual({ horizontal: 110, top: 100, width: 190, height: 210 });
  });

  it('resizes the corners mirrored', () => {
    expect(resizeRect(start, edges('ne'), 10, 10, true)).toEqual({ horizontal: 90, top: 110, width: 210, height: 190 });
    expect(resizeRect(start, edges('sw'), 10, 10, true)).toEqual({ horizontal: 100, top: 100, width: 190, height: 210 });
  });

  it('can reach a negative size, which the caller floors', () => {
    expect(resizeRect(start, edges('e'), -300, 0, false).width).toBe(-100);
  });

  it('changes nothing for no edges, and does not mutate the start', () => {
    expect(resizeRect(start, { top: false, bottom: false, left: false, right: false }, 50, 50, false)).toEqual(start);
    resizeRect(start, edges('se'), 50, 50, false);
    expect(start).toEqual({ horizontal: 100, top: 100, width: 200, height: 200 });
  });
});

describe('edgesOfHandle', () => {
  it('maps each of the eight handles to the edges it drags', () => {
    expect(edgesOfHandle('n')).toEqual({ top: true, bottom: false, left: false, right: false });
    expect(edgesOfHandle('s')).toEqual({ top: false, bottom: true, left: false, right: false });
    expect(edgesOfHandle('e')).toEqual({ top: false, bottom: false, left: false, right: true });
    expect(edgesOfHandle('w')).toEqual({ top: false, bottom: false, left: true, right: false });
    expect(edgesOfHandle('ne')).toEqual({ top: true, bottom: false, left: false, right: true });
    expect(edgesOfHandle('nw')).toEqual({ top: true, bottom: false, left: true, right: false });
    expect(edgesOfHandle('se')).toEqual({ top: false, bottom: true, left: false, right: true });
    expect(edgesOfHandle('sw')).toEqual({ top: false, bottom: true, left: true, right: false });
  });
});

describe('movesHorizontalAnchor', () => {
  it('is the left edge in left-to-right rendering', () => {
    expect(movesHorizontalAnchor(edgesOfHandle('w'), false)).toBe(true);
    expect(movesHorizontalAnchor(edgesOfHandle('e'), false)).toBe(false);
  });

  it('is the right edge when mirrored', () => {
    expect(movesHorizontalAnchor(edgesOfHandle('e'), true)).toBe(true);
    expect(movesHorizontalAnchor(edgesOfHandle('w'), true)).toBe(false);
  });

  it('is false for a handle on a horizontal edge only', () => {
    expect(movesHorizontalAnchor(edgesOfHandle('n'), false)).toBe(false);
    expect(movesHorizontalAnchor(edgesOfHandle('s'), true)).toBe(false);
  });
});

describe('pixelsToGridPosition', () => {
  const size = { w: 3, h: 2 };

  it('converts an exact cell origin back to its cell', () => {
    expect(pixelsToGridPosition(210, 170, size, settings)).toEqual({ x: 2, y: 1 });
    expect(pixelsToGridPosition(10, 10, size, settings)).toEqual({ x: 0, y: 0 });
  });

  it('rounds to the nearest cell', () => {
    expect(pixelsToGridPosition(259, 169, size, settings)).toEqual({ x: 2, y: 1 });
    expect(pixelsToGridPosition(261, 251, size, settings)).toEqual({ x: 3, y: 2 });
  });

  it('keeps the item inside the columns, using its own width', () => {
    expect(pixelsToGridPosition(5000, 10, size, settings)).toEqual({ x: 9, y: 0 });
    expect(pixelsToGridPosition(5000, 10, { w: 12, h: 1 }, settings)).toEqual({ x: 0, y: 0 });
  });

  it('keeps an item wider than the grid at column 0', () => {
    expect(pixelsToGridPosition(500, 10, { w: 20, h: 1 }, settings).x).toBe(0);
  });

  it('keeps the item from going above the top or left of the grid', () => {
    expect(pixelsToGridPosition(-500, -500, size, settings)).toEqual({ x: 0, y: 0 });
  });

  it('has no row limit unless maxRows is given', () => {
    expect(pixelsToGridPosition(10, 1610, size, settings).y).toBe(10);
    expect(pixelsToGridPosition(10, 1610, size, { ...settings, maxRows: undefined }).y).toBe(10);
  });

  it('keeps the item inside maxRows, using its own height', () => {
    expect(pixelsToGridPosition(10, 5000, size, { ...settings, maxRows: 4 }).y).toBe(2);
    expect(pixelsToGridPosition(10, 5000, { w: 3, h: 4 }, { ...settings, maxRows: 4 }).y).toBe(0);
    expect(pixelsToGridPosition(10, 5000, { w: 3, h: 9 }, { ...settings, maxRows: 4 }).y).toBe(0);
  });

  it('falls back to column 0 while the grid has no usable width', () => {
    // A 10px container with 12 columns and 10px gaps makes the column pitch exactly 0; 0px makes it negative.
    expect(pixelsToGridPosition(500, 10, size, { ...settings, containerWidth: 10 }).x).toBe(0);
    expect(pixelsToGridPosition(500, 10, size, { ...settings, containerWidth: 0 }).x).toBe(0);
  });

  it('measures the row from the top edge minus the gap, not plus it', () => {
    // Row 0 starts at 10; row 1 at 170. 70 is closer to row 0 (60 past the gap of 160 pitch), 90 is exactly half way and rounds up.
    expect(pixelsToGridPosition(10, 70, size, settings).y).toBe(0);
    expect(pixelsToGridPosition(10, 90, size, settings).y).toBe(1);
  });

  it('uses a container that is exactly one pixel wide', () => {
    // colWidth = (1 - 0) / 2 = 0.5, so the column pitch is 0.5 and 0.5px is column 1.
    const tiny: IGridUnitSettings = { colNum: 2, rowHeight: 150, margin: [0, 0], containerWidth: 1 };
    expect(pixelsToGridPosition(0.5, 0, { w: 1, h: 1 }, tiny)).toEqual({ x: 1, y: 0 });
  });

  it('works with a different gap and row height', () => {
    const other: IGridUnitSettings = { colNum: 4, rowHeight: 50, margin: [20, 5], containerWidth: 500 };
    // colWidth = (500 - 5 * 20) / 4 = 100, column pitch 120, row pitch 55.
    expect(pixelsToGridPosition(140, 60, { w: 1, h: 1 }, other)).toEqual({ x: 1, y: 1 });
  });
});

describe('pixelsToGridSize', () => {
  it('converts a pixel size back to cells', () => {
    expect(pixelsToGridSize(290, 310, settings)).toEqual({ w: 3, h: 2 });
    expect(pixelsToGridSize(90, 150, settings)).toEqual({ w: 1, h: 1 });
  });

  it('rounds to the nearest cell', () => {
    expect(pixelsToGridSize(339, 469, settings)).toEqual({ w: 3, h: 3 });
    expect(pixelsToGridSize(341, 471, settings)).toEqual({ w: 4, h: 3 });
  });

  it('never gives less than one cell each way', () => {
    expect(pixelsToGridSize(0, 0, settings)).toEqual({ w: 1, h: 1 });
    expect(pixelsToGridSize(-400, -400, settings)).toEqual({ w: 1, h: 1 });
  });

  it('adds the gap to the height before dividing, so a size just past half a row rounds up', () => {
    // (230 + 10) / 160 = 1.5 rounds to 2; (230 - 10) / 160 = 1.375 would give 1.
    expect(pixelsToGridSize(150, 230, settings).h).toBe(2);
  });

  it('uses a container that is exactly one pixel wide', () => {
    const tiny: IGridUnitSettings = { colNum: 2, rowHeight: 150, margin: [0, 0], containerWidth: 1 };
    expect(pixelsToGridSize(1, 150, tiny)).toEqual({ w: 2, h: 1 });
  });

  it('gives one column while the grid has no usable width', () => {
    expect(pixelsToGridSize(900, 150, { ...settings, containerWidth: 10 }).w).toBe(1);
    expect(pixelsToGridSize(900, 150, { ...settings, containerWidth: 0 }).w).toBe(1);
  });

  it('works with a different gap and row height', () => {
    const other: IGridUnitSettings = { colNum: 4, rowHeight: 50, margin: [20, 5], containerWidth: 500 };
    expect(pixelsToGridSize(220, 105, other)).toEqual({ w: 2, h: 2 });
  });
});

describe('rowsForContentHeight', () => {
  it('rounds the content height plus a margin up to whole rows', () => {
    expect(rowsForContentHeight(310, 150, 10)).toBe(2);
    expect(rowsForContentHeight(311, 150, 10)).toBe(3);
    expect(rowsForContentHeight(150, 150, 10)).toBe(1);
  });

  it('gives at least one row for empty or negative content', () => {
    expect(rowsForContentHeight(0, 150, 10)).toBe(1);
    expect(rowsForContentHeight(-500, 150, 10)).toBe(1);
  });

  it('uses the given row height and margin', () => {
    expect(rowsForContentHeight(100, 40, 10)).toBe(3);
    expect(rowsForContentHeight(100, 40, 0)).toBe(3);
    expect(rowsForContentHeight(80, 40, 0)).toBe(2);
  });
});
