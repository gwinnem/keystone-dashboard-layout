import { calcColWidth, findAlignmentGuides, findSnapAdjustment, findSpacingIndicators } from 'keystone-dashboard-layout-core';
import type { IAlignmentGuide, ILayoutItem, ISpacingIndicator, TLayout } from 'keystone-dashboard-layout-core';

/** The grid measurements the guides are drawn from. */
export interface IGuideSettings {
  /** The number of columns. */
  colNum: number;
  /** Row height in pixels. */
  rowHeight: number;
  /** `[horizontal, vertical]` margin in pixels. */
  margin: [number, number];
  /** The container width in pixels. */
  containerWidth: number;
  /** Whether the grid is mirrored: horizontal offsets are then measured from the right. */
  rtl: boolean;
}

/** The alignment guides and spacing indicators of one gesture step. */
export interface IGuideSet {
  /** Edge alignments with other items. */
  alignment: IAlignmentGuide[];
  /** Gaps to the nearest neighbour on each side. */
  spacing: ISpacingIndicator[];
}

/** No guides at all. */
export const NO_GUIDES: IGuideSet = { alignment: [], spacing: [] };

/** One spacing indicator ready to draw: the position of its badge and the text it shows. */
export interface ISpacingIndicatorView {
  /** The axis the gap lies along. */
  axis: 'x' | 'y';
  /** The `style` attribute of the badge: its centre point, in pixels from the grid's top left corner. */
  style: string;
  /** The text, for example `2 cols` or `1 row`. */
  label: string;
}

/**
 * The width of one column in pixels, never below 0. The core calculation rejects a container narrower than one pixel, which is what a
 * grid that has not been measured yet has, so that case is answered here with 0 instead of throwing in the middle of a drag.
 */
function columnWidth(settings: IGuideSettings): number {
  if(settings.containerWidth < 1) {
    return 0;
  }
  return Math.max(0, calcColWidth(settings.containerWidth, settings.margin[0], settings.colNum));
}

/** The horizontal offset property: `left`, or `right` for a mirrored grid. */
function horizontalProperty(rtl: boolean): 'left' | 'right' {
  return rtl ? 'right' : 'left';
}

/**
 * The `style` of one alignment guide: a one pixel line across the whole grid. A guide on the x axis is vertical and sits at the
 * pixel offset of its column; one on the y axis is horizontal and sits at the offset of its row.
 */
export function alignmentGuideStyle(guide: IAlignmentGuide, settings: IGuideSettings): string {
  if(guide.axis === 'x') {
    const offset = guide.position * (columnWidth(settings) + settings.margin[0]) + settings.margin[0];
    return `${horizontalProperty(settings.rtl)}:${offset}px;top:0;height:100%;width:1px`;
  }
  const offset = guide.position * (settings.rowHeight + settings.margin[1]) + settings.margin[1];
  return `top:${offset}px;left:0;width:100%;height:1px`;
}

/** The label of a gap: `1 col`, `3 cols`, `1 row` or `2 rows`. */
export function spacingLabel(indicator: ISpacingIndicator): string {
  const unit = indicator.axis === 'x' ? 'col' : 'row';
  return `${indicator.distance} ${unit}${indicator.distance === 1 ? '' : 's'}`;
}

/**
 * Turns a spacing indicator into the badge that labels it. The badge is centred on the middle of the gap along the gap's axis, and
 * on the middle of the active item across it (the shared stylesheet centres a badge on its own left/top point). In a mirrored grid
 * the horizontal position is measured from the right edge and converted, so the badge still uses `left`.
 *
 * @param indicator The gap found by the core helper.
 * @param active The item being dragged or resized, at its live position.
 * @param settings The grid measurements.
 */
export function spacingIndicatorView(indicator: ISpacingIndicator, active: ILayoutItem, settings: IGuideSettings): ISpacingIndicatorView {
  const colWidth = columnWidth(settings);
  const [marginX, marginY] = settings.margin;
  const midpoint = (indicator.gapStart + indicator.gapEnd) / 2;
  let horizontal: number;
  let top: number;
  if(indicator.axis === 'x') {
    horizontal = midpoint * (colWidth + marginX) + marginX / 2;
    top = (active.y + active.h / 2) * (settings.rowHeight + marginY) + marginY / 2;
  } else {
    horizontal = (active.x + active.w / 2) * (colWidth + marginX) + marginX / 2;
    top = midpoint * (settings.rowHeight + marginY) + marginY / 2;
  }
  const left = settings.rtl ? settings.containerWidth - horizontal : horizontal;
  return { axis: indicator.axis, label: spacingLabel(indicator), style: `left:${Math.round(left)}px;top:${Math.round(top)}px` };
}

/**
 * The guides for an item at its live position, from what is switched on.
 *
 * @param layout The layout with the item at its live position.
 * @param active The item being dragged or resized.
 * @param showAlignment Whether alignment guides are wanted.
 * @param showSpacing Whether spacing indicators are wanted.
 */
export function computeGuides(layout: TLayout, active: ILayoutItem, showAlignment: boolean, showSpacing: boolean): IGuideSet {
  return {
    alignment: showAlignment ? findAlignmentGuides(layout, active) : [],
    spacing: showSpacing ? findSpacingIndicators(layout, active) : [],
  };
}

/**
 * Where a dragged item snaps to: the position of `item` moved onto the nearest aligned edge of another item, within
 * `threshold` cells. An axis with nothing close keeps the item's own value. With a `threshold` of 0 or less nothing snaps.
 */
export function snapPosition(layout: TLayout, item: ILayoutItem, threshold: number): { x: number; y: number } {
  const adjustment = findSnapAdjustment(layout, item, threshold);
  return { x: adjustment.x ?? item.x, y: adjustment.y ?? item.y };
}
