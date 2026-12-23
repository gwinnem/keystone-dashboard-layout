import { calcColWidth, calcMaximizedPosition, clamp, getLayoutItem, resolveAriaLabels } from 'keystone-dashboard-layout-core';
import type { IGridAriaLabels, ILayoutItem, IPositionStrategy, TLayout, TResizeHandle } from 'keystone-dashboard-layout-core';

/** A layout item's position and size in grid units after it has been fitted to the columns. */
export interface IItemGridBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** An item's place inside the container in pixels. `left` is set for left-to-right rendering, `right` for mirrored. */
export interface IItemPixelBox {
  top: number;
  left?: number;
  right?: number;
  width: number;
  height: number;
}

/** What the position maths needs from the grid. */
export interface IItemPositionSettings {
  colNum: number;
  rowHeight: number;
  margin: [number, number];
  containerWidth: number;
}

/**
 * Everything `resolveItemState` reads from the grid. `GridLayout`'s context satisfies this, so a `GridItem` passes its context
 * straight in.
 */
export interface IItemGridSettings extends IItemPositionSettings {
  isDraggable: boolean;
  isResizable: boolean;
  enableEditMode: boolean;
  isMirrored: boolean;
  positionStrategy: IPositionStrategy;
  showResizeHandles: boolean;
  resizeHandleColor: string;
  resizeHandles: TResizeHandle[];
  borderRadiusPx: number;
  useBorderRadius: boolean;
  ariaLabels: IGridAriaLabels | undefined;
}

/** The per-item settings a `GridItem` prop may override. */
export interface IItemOverrides {
  isDraggable?: boolean;
  isResizable?: boolean;
  isStatic?: boolean;
  resizeHandles?: TResizeHandle[];
  hasHeader?: boolean;
  extraClass?: string;
  /** Whether a drag of this item is in progress. */
  isDragging?: boolean;
  /** Whether a resize of this item is in progress. */
  isResizing?: boolean;
  /** Whether the item is marked as selected. */
  isSelected?: boolean;
  /**
   * The pixel rectangle to draw the item at instead of the one its grid box gives. Set while a drag or resize is in progress, so
   * the item follows the pointer freely while the layout (and the placeholder) snaps to cells. `horizontal` is the `left` offset,
   * or the `right` offset for a mirrored item.
   */
  liveRect?: { horizontal: number; top: number; width: number; height: number };
  /**
   * Set while an item of the grid is maximized. The maximized item fills the container (`containerHeight` is the grid's own
   * height) and cannot be dragged or resized; every other item is hidden.
   */
  maximize?: { isMaximized: boolean; isHidden: boolean; containerHeight: number };
}

/**
 * Converts a live drag/resize rectangle to the pixel box the position strategy takes. Width and height never go below 0, since a
 * pointer dragged past the opposite edge would otherwise give a negative size.
 */
export function liveRectToPixelBox(rect: { horizontal: number; top: number; width: number; height: number }, rtl: boolean): IItemPixelBox {
  const width = Math.max(0, rect.width);
  const height = Math.max(0, rect.height);
  return rtl ? { top: rect.top, right: rect.horizontal, width, height } : { top: rect.top, left: rect.horizontal, width, height };
}

/** The fully resolved state of one item: what it may do, how it is laid out, and what its element looks like. */
export interface IItemState {
  box: IItemGridBox;
  isStatic: boolean;
  isDraggable: boolean;
  isResizable: boolean;
  isDragging: boolean;
  isResizing: boolean;
  isSelected: boolean;
  /** Whether the item fills the whole container. */
  isMaximized: boolean;
  /** Whether the item is hidden because another one is maximized. */
  isHidden: boolean;
  /** The resize handles this item gets: the prop, else the layout entry, else the grid-wide default. */
  resizeHandles: TResizeHandle[];
  rtl: boolean;
  classes: string;
  style: string;
  ariaLabels: Required<IGridAriaLabels>;
  /** `aria-roledescription` text, or `undefined` for an item with nothing interactive to describe. */
  roleDescription: string | undefined;
  /** Keyboard instructions read through `aria-describedby`; an empty string when there are none. */
  instructions: string;
}

/** The warning logged when a `GridItem`'s id matches nothing in the layout. */
export function unknownItemMessage(id: string | number): string {
  return `GridItem "${id}" has no matching entry in the grid's layout and is not rendered.`;
}

/** Finds a layout entry by id, or `undefined` when there is none. */
export function findLayoutItem(layout: TLayout, id: string | number): ILayoutItem | undefined {
  return getLayoutItem(layout, id);
}

/**
 * Fits an item to the grid: the width is at least one column and at most all of them, the height at least one row, and the item
 * stays inside the columns and never above row 0. An item placed outside the container is therefore pulled back in, not lost.
 */
export function fitItemToGrid(item: ILayoutItem, colNum: number): IItemGridBox {
  const w = clamp(item.w, 1, Math.max(1, colNum));
  return {
    x: clamp(item.x, 0, Math.max(0, colNum - w)),
    y: Math.max(0, item.y),
    w,
    h: Math.max(1, item.h),
  };
}

/**
 * An item's size in pixels along one axis: `units` cells of `cellSize` plus the margins between them. Same arithmetic as the
 * React package. It does not use the core `calcGridItemWH`, which throws for a non-positive cell size, because the grid is
 * seeded with a small width before it is measured and that makes the column width negative for a moment.
 */
export function calcSpanPx(units: number, cellSize: number, marginPx: number): number {
  return Math.round(cellSize * units + Math.max(0, units - 1) * marginPx);
}

/**
 * The pixel position of an item inside the container: the same arithmetic as the React package, built on the core column-width
 * helper. `rtl` puts the horizontal offset in `right` instead of `left`.
 */
export function calcItemPixelBox(box: IItemGridBox, settings: IItemPositionSettings, rtl: boolean): IItemPixelBox {
  const colWidth = calcColWidth(settings.containerWidth, settings.margin[0], settings.colNum);
  const horizontal = Math.round(colWidth * box.x + (box.x + 1) * settings.margin[0]);
  const top = Math.round(settings.rowHeight * box.y + (box.y + 1) * settings.margin[1]);
  const width = calcSpanPx(box.w, colWidth, settings.margin[0]);
  const height = calcSpanPx(box.h, settings.rowHeight, settings.margin[1]);
  return rtl ? { top, right: horizontal, width, height } : { top, left: horizontal, width, height };
}

/** Converts a camelCase style key to its CSS property name (`WebkitTransform` → `-webkit-transform`, `msTransform` → `-ms-transform`). */
export function toCssProperty(key: string): string {
  const dashed = key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
  return /^ms-/.test(dashed) ? `-${dashed}` : dashed;
}

/** Serialises a style object, as a positioning strategy returns it, into an inline `style` string. */
export function styleToString(style: Record<string, string | number>): string {
  return Object.entries(style)
    .map(([key, value]) => `${toCssProperty(key)}:${value}`)
    .join(';');
}

/** The id of the element holding an item's keyboard instructions, for `aria-describedby`. */
export function instructionsId(id: string | number): string {
  return `kdl-grid-item-instructions-${id}`;
}

/**
 * Resolves everything an item needs to render. A setting is taken from the `GridItem` prop first, then from the layout entry,
 * then from the grid-wide default. An item is only draggable or resizable when it is not static and edit mode is on.
 */
export function resolveItemState(item: ILayoutItem, overrides: IItemOverrides, grid: IItemGridSettings): IItemState {
  const box = fitItemToGrid(item, grid.colNum);
  const isStatic = overrides.isStatic ?? item.isStatic ?? false;
  const isMaximized = overrides.maximize?.isMaximized ?? false;
  const isHidden = overrides.maximize?.isHidden ?? false;
  const editable = !isStatic && !isMaximized && (item.enableEditMode ?? grid.enableEditMode);
  const isDraggable = editable && (overrides.isDraggable ?? item.isDraggable ?? grid.isDraggable);
  const isResizable = editable && (overrides.isResizable ?? item.isResizable ?? grid.isResizable);
  const isDragging = overrides.isDragging ?? false;
  const isResizing = overrides.isResizing ?? false;
  const isSelected = overrides.isSelected ?? false;
  const rtl = grid.isMirrored && item.isMirrored !== false;
  const showHandles = item.showResizeHandles ?? grid.showResizeHandles;
  const handleColor = item.resizeHandleColor ?? grid.resizeHandleColor;
  const radius = (item.useBorderRadius ?? grid.useBorderRadius) ? (item.borderRadiusPx ?? grid.borderRadiusPx) : undefined;
  const ariaLabels = resolveAriaLabels(grid.ariaLabels, item.ariaLabels);

  const position = overrides.maximize && isMaximized
    ? calcMaximizedPosition({ containerWidth: grid.containerWidth, containerHeight: overrides.maximize.containerHeight, margin: grid.margin, rtl })
    : { ...(overrides.liveRect ? liveRectToPixelBox(overrides.liveRect, rtl) : calcItemPixelBox(box, grid, rtl)), rtl };
  const style = [
    styleToString(grid.positionStrategy.getStyle(position)),
    isHidden ? 'display:none' : '',
    item.zIndex === undefined || item.zIndex === null ? '' : `z-index:${item.zIndex}`,
    radius === undefined ? '' : `border-radius:${radius}px`,
    showHandles ? `--kdl-resize-handle-color:${handleColor}` : '',
  ]
    .filter(part => part !== '')
    .join(';');

  const classes = [
    'kdl-grid-item',
    grid.positionStrategy.className,
    overrides.hasHeader ? 'kdl-grid-item--has-header' : '',
    isStatic ? 'kdl-grid-item--static' : '',
    isDraggable ? 'kdl-grid-item--draggable' : '',
    isDragging ? 'kdl-grid-item--dragging' : '',
    isResizing ? 'kdl-grid-item--resizing' : '',
    isSelected ? 'kdl-grid-item--selected' : '',
    isMaximized ? 'kdl-grid-item--maximized' : '',
    rtl ? 'kdl-grid-item--rtl' : '',
    showHandles ? 'kdl-grid-item--show-resize-handles' : '',
    overrides.extraClass ?? '',
  ]
    .filter(part => part !== undefined && part !== '')
    .join(' ');

  const instructions = [isDraggable ? ariaLabels.moveInstruction : '', isResizable ? ariaLabels.resizeInstruction : ''].filter(text => text !== '').join(' ');

  return {
    box,
    isStatic,
    isDraggable,
    isResizable,
    isDragging,
    isResizing,
    isSelected,
    isMaximized,
    isHidden,
    resizeHandles: overrides.resizeHandles ?? item.resizeHandles ?? grid.resizeHandles,
    rtl,
    classes,
    style,
    ariaLabels,
    roleDescription: isDraggable || isResizable ? ariaLabels.itemRoleDescription : undefined,
    instructions,
  };
}
