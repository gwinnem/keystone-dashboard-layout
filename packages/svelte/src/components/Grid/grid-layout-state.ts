import {
  ECompactType as CompactType,
  EErrorMessage,
  calcColWidth,
  clamp,
  cloneLayout,
  correctBounds,
  getBottomYCoordinate,
  getCompactor,
  getLayoutItem,
  layoutValidator,
  moveElement,
  swapElement,
} from 'keystone-dashboard-layout-core';
import type { ECompactType, ICompactor, ILayoutItem, ISwapDragState, TCollisionMode, TLayout } from 'keystone-dashboard-layout-core';
import { calcSpanPx } from './grid-item-position';
import { groupMovePassengers, groupResizePassengers } from './grid-group';
import type { TStartPositions, TStartSizes } from './grid-group';

/** The container width used until the grid has been measured (the React package seeds the same value). */
export const SEED_CONTAINER_WIDTH = 100;

/**
 * Throws the core validator's own error when the layout is not valid, so every framework package reports the identical message.
 * An empty layout is valid.
 *
 * @param layout The layout to check.
 * @throws {Error} `EErrorMessage.INVALID_LAYOUT_VALIDATED` for an invalid layout.
 */
export function assertValidLayout(layout: TLayout): void {
  if(!layoutValidator(layout)) {
    throw new Error(EErrorMessage.INVALID_LAYOUT_VALIDATED);
  }
}

/**
 * The container height in pixels for a layout: every occupied row plus the vertical margins, the same formula as the Vue
 * package. An empty layout gives one margin, so the container is never taller than it needs to be.
 */
export function calcContainerHeight(layout: TLayout, rowHeight: number, margin: [number, number]): number {
  return Math.round(getBottomYCoordinate(layout) * (rowHeight + margin[1]) + margin[1]);
}

/**
 * How the grid sizes its container: `'auto'` sets the height to the layout's bottom edge, `'fixed'` sets none (the consumer's CSS
 * decides), `'scroll'` sets none and scrolls vertically when the items are taller than the container, and `'fit'` fills the parent
 * (`100%`) and scrolls vertically. The same four modes as the Vue package.
 */
export type THeightMode = 'auto' | 'fixed' | 'scroll' | 'fit';

/**
 * The mode in force: an explicit `heightMode` always wins; `null` or `undefined` defers to `autoSize`, which means `'auto'` when on
 * and `'fixed'` when off, so a grid that does not use `heightMode` behaves as before.
 */
export function resolveHeightMode(heightMode: THeightMode | null | undefined, autoSize: boolean): THeightMode {
  return heightMode ?? (autoSize ? 'auto' : 'fixed');
}

/** The pitch of the grid lines in pixels: the distance from one line to the next, across and down. */
export interface IGridLineSizes {
  /** One column plus one horizontal margin. */
  column: number;
  /** One row plus one vertical margin. */
  row: number;
}

/**
 * The pitch of the grid lines for the columns, row height and margin in use: a column and a row, each plus its margin, so the lines
 * fall on the cell edges items snap to. `colNum` is the column count actually in use (the active breakpoint's, when responsive).
 */
export function calcGridLineSizes(containerWidth: number, colNum: number, rowHeight: number, margin: [number, number]): IGridLineSizes {
  return { column: calcColWidth(containerWidth, margin[0], colNum) + margin[0], row: rowHeight + margin[1] };
}

/**
 * The inline style of the grid's root element: the height and overflow the resolved height mode calls for (see
 * {@link THeightMode}; `heightMode` left out follows `autoSize`), the transition custom properties and, when `gridLineSizes` is
 * given, the grid-line custom properties (`--kdl-grid-line-column-size`, `--kdl-grid-line-row-size`).
 */
export function buildRootStyle(
  autoSize: boolean,
  containerHeight: number,
  transitionDurationMs: number,
  transitionTimingFunction: string,
  gridLineSizes?: IGridLineSizes,
  heightMode?: THeightMode | null,
): string {
  const mode = resolveHeightMode(heightMode, autoSize);
  const scrolls = mode === 'scroll' || mode === 'fit';
  return [
    mode === 'auto' ? `height:${containerHeight}px` : '',
    mode === 'fit' ? 'height:100%' : '',
    scrolls ? 'overflow-y:auto' : '',
    `--kdl-transition-duration:${transitionDurationMs}ms`,
    `--kdl-transition-timing:${transitionTimingFunction}`,
    gridLineSizes ? `--kdl-grid-line-column-size:${gridLineSizes.column}px` : '',
    gridLineSizes ? `--kdl-grid-line-row-size:${gridLineSizes.row}px` : '',
  ]
    .filter(part => part !== '')
    .join(';');
}

/** The class list of the grid's root element; `kdl-grid-layout--grid-lines` is added when the grid lines are on. */
export function buildRootClass(extraClass: string | undefined, showGridLines = false): string {
  return ['kdl-grid-layout', showGridLines ? 'kdl-grid-layout--grid-lines' : '', extraClass ?? ''].filter(part => part !== '').join(' ');
}

/** Picks the compactor: a custom one wins, otherwise the built-in one for `compactType`. */
export function resolveCompactor(compactType: ECompactType, compactor: ICompactor | null | undefined): ICompactor {
  return compactor ?? getCompactor(compactType);
}

/** The drag floor `restoreOnDrag` keeps while a drag runs: where every item began, and the dragged item that is held where it is. */
export interface IDragFloor {
  /** Where every item stood when the drag began. */
  minPositions: TPositionsBeforeDrag;
  /** The id of the dragged item, which the compaction leaves where it is. */
  anchorId: string | number;
}

/**
 * Returns a new, bounds-corrected and compacted copy of a layout. The input and its items are never mutated.
 *
 * With a `floor` (the grid's `restoreOnDrag` while a drag runs) the compaction does not lift an item above where it began and holds
 * the dragged item where it is, the same rules {@link applyMove} applies, so a layout written by a move is not compacted differently
 * when the grid reads it back. The anchor mark is only for the compaction: the dragged entry gets its own `isStatic` back.
 */
export function compactToLayout(layout: TLayout, cols: number, compactType: ECompactType, compactor: ICompactor | null | undefined, floor?: IDragFloor): TLayout {
  const copy = correctBounds(cloneLayout(layout), { cols }, false);
  const strategy = resolveCompactor(compactType, compactor);
  if(!floor) {
    return strategy.compact(copy, cols, { compactType });
  }
  const ownStatic = getLayoutItem(copy, floor.anchorId)?.isStatic;
  const anchored = copy.map(entry => (entry.i === floor.anchorId ? { ...entry, isStatic: true } : entry));
  const compacted = strategy.compact(anchored, cols, { compactType, minPositions: floor.minPositions });
  const dragged = getLayoutItem(compacted, floor.anchorId);
  if(dragged) {
    restoreStaticValue(dragged, ownStatic);
  }
  return compacted;
}

/** Whether two layouts place every item identically (same order, ids, positions and sizes). */
export function layoutsEqual(a: TLayout, b: TLayout): boolean {
  if(a.length !== b.length) {
    return false;
  }
  return a.every((item, index) => {
    const other = b[index];
    return item.i === other.i && item.x === other.x && item.y === other.y && item.w === other.w && item.h === other.h;
  });
}

/** Where every item stood when a drag began, by id: the floor `restoreOnDrag` keeps the compaction from lifting an item above. */
export type TPositionsBeforeDrag = Record<string | number, { x: number; y: number }>;

/** Settings a move or a resize needs from the grid. */
export interface IGridOperationSettings {
  colNum: number;
  rowHeight: number;
  margin: [number, number];
  containerWidth: number;
  preventCollision: boolean;
  compactType: ECompactType;
  compactor: ICompactor | null | undefined;
  /** The most rows the grid may hold; items are kept inside it. Left out, there is no limit. */
  maxRows?: number;
  /** How a dragged item resolves a collision: push the other item away (default) or swap places with it. */
  collisionMode?: TCollisionMode;
  /** A move that crosses another item pushes it sideways (in the direction of the move) instead of down. Default `false`. */
  horizontalShift?: boolean;
  /**
   * Where every item stood when the drag began. When given, the compaction after a move does not lift an item above (or, for
   * horizontal compaction, left of) that place, and the dragged item itself is left out of the compaction, so it stays where it
   * was dropped. Only a move reads it; the grid fills it while `restoreOnDrag` is on and a drag is running.
   */
  minPositions?: TPositionsBeforeDrag;
}

/** The result of a move or resize: the new layout and the changed item as it now stands. */
export interface IGridOperationResult {
  layout: TLayout;
  item: ILayoutItem;
}

/**
 * Per-item settings a `GridItem` prop supplies, which win over the same fields on the layout entry. Any field left out defers to
 * the entry.
 */
export interface IItemOperationOverrides {
  isStatic?: boolean;
  minW?: number;
  maxW?: number;
  minH?: number;
  maxH?: number;
}

/**
 * Moves one item to a grid position and returns the new, compacted layout, or `null` when the id is unknown or the item is
 * static. The target is clamped so the item stays inside the columns and never goes above row 0. Nothing is mutated.
 *
 * An `isStatic: false` override makes a layout entry that is marked static movable for this call. The core `moveElement` refuses
 * to move any entry marked static, so the copy is un-marked while it moves and marked again afterwards; the entry therefore stays
 * static in the returned layout and the compaction after the move still treats it as an anchor.
 *
 * With `group` (where the selected items stood when the group move began) the other selected items move by the same distance as
 * the clamped target of this item, so the group keeps its shape; see `groupMovePassengers`.
 */
export function applyMove(
  layout: TLayout,
  id: string | number,
  x: number,
  y: number,
  settings: IGridOperationSettings,
  overrides: IItemOperationOverrides = {},
  swapState?: ISwapDragState,
  group?: TStartPositions,
): IGridOperationResult | null {
  const copy = cloneLayout(layout);
  const item = getLayoutItem(copy, id);
  // Read before the guard below, which would otherwise narrow `item.isStatic` to a type that can no longer be `true`.
  const entryIsStatic = item?.isStatic === true;
  if(!item || (overrides.isStatic ?? entryIsStatic)) {
    return null;
  }
  const targetX = clamp(x, 0, Math.max(0, settings.colNum - item.w));
  const targetY = clamp(y, 0, Math.max(0, (settings.maxRows ?? Infinity) - item.h));
  if(group) {
    groupMovePassengers(copy, id, group, targetX, targetY, settings).forEach((position, passengerId) => {
      const passenger = getLayoutItem(copy, passengerId) as ILayoutItem;
      passenger.x = position.x;
      passenger.y = position.y;
    });
  }
  // Read before anything below changes it, so it can be put back after the compaction.
  const entryStaticValue = item.isStatic;
  if(entryIsStatic) {
    item.isStatic = false;
  }
  // With `collisionMode` 'swap', a move onto exactly one other movable item swaps the two; anything else falls back to the push.
  const swapped = settings.collisionMode === 'swap' && swapState !== undefined && swapElement(copy, item, targetX, targetY, settings.colNum, swapState);
  const moved = swapped ? copy : moveElement(copy, item, targetX, targetY, true, settings.horizontalShift === true, settings.preventCollision);
  if(entryIsStatic) {
    item.isStatic = true;
  }
  const minPositions = settings.minPositions;
  // `restoreOnDrag`: the dragged item is an anchor for the compaction (so it is not pulled back up) and the others may not rise past
  // where they stood when the drag began. The anchor is a marked copy of the entry, so the compaction sees it and nothing else does.
  const compactInput = minPositions ? moved.map(entry => (entry.i === id ? { ...entry, isStatic: true } : entry)) : moved;
  const compacted = resolveCompactor(settings.compactType, settings.compactor).compact(compactInput, settings.colNum, { compactType: settings.compactType, minPositions });
  const result = getLayoutItem(compacted, id) as ILayoutItem;
  // The anchor mark was only for the compaction: put the entry's own value back, or none if it had none. With no anchor this
  // writes the value the item already has.
  restoreStaticValue(result, entryStaticValue);
  return { layout: compacted, item: result };
}

/**
 * Gives an item back its own `isStatic` value after the compaction held it as an anchor: the value it had, or no `isStatic` key at all
 * when it had none (so a layout entry that never set the field does not gain one).
 */
function restoreStaticValue(item: ILayoutItem, value: boolean | undefined): void {
  if(value === undefined) {
    delete item.isStatic;
  } else {
    item.isStatic = value;
  }
}

/**
 * Resizes one item to a size in grid units and returns the new, compacted layout, or `null` when the id is unknown or the item is
 * static. The size respects the item's `minW`/`maxW`/`minH`/`maxH`, a minimum of one cell, and the columns to the right of it.
 * Nothing is mutated.
 *
 * With `group` (how large the selected items were when the group resize began) the other selected items grow or shrink by the
 * same number of cells as this one, within their own limits; see `groupResizePassengers`.
 */
export function applyResize(
  layout: TLayout,
  id: string | number,
  w: number,
  h: number,
  settings: IGridOperationSettings,
  overrides: IItemOperationOverrides = {},
  position?: { x: number; y: number },
  group?: TStartSizes,
): IGridOperationResult | null {
  const copy = cloneLayout(layout);
  const item = getLayoutItem(copy, id);
  if(!item || (overrides.isStatic ?? item.isStatic)) {
    return null;
  }
  const minW = overrides.minW ?? item.minW ?? 1;
  const minH = overrides.minH ?? item.minH ?? 1;
  // A resize from the left or top edge also moves the item (`position`), so the limits are measured from where it will be.
  const targetX = position ? Math.max(0, position.x) : item.x;
  const targetY = position ? Math.max(0, position.y) : item.y;
  const maxW = Math.min(overrides.maxW ?? item.maxW ?? Infinity, settings.colNum - targetX);
  const maxH = Math.min(overrides.maxH ?? item.maxH ?? Infinity, (settings.maxRows ?? Infinity) - targetY);
  item.w = clamp(w, minW, Math.max(minW, maxW));
  item.h = clamp(h, minH, Math.max(minH, maxH));
  item.x = clamp(targetX, 0, Math.max(0, settings.colNum - item.w));
  item.y = targetY;
  if(group) {
    groupResizePassengers(copy, id, group, item.w, item.h, settings).forEach((size, passengerId) => {
      const passenger = getLayoutItem(copy, passengerId) as ILayoutItem;
      passenger.w = size.w;
      passenger.h = size.h;
    });
  }
  const compacted = resolveCompactor(settings.compactType, settings.compactor).compact(copy, settings.colNum, { compactType: settings.compactType });
  return { layout: compacted, item: getLayoutItem(compacted, id) as ILayoutItem };
}

/**
 * Compacts a layout on request (the `compactNow` method). A manual tidy-up always tidies: `ECompactType.NONE` only switches off
 * the automatic compaction during drag and resize, so it falls back to vertical compaction here; every other direction is kept.
 * A custom compactor still wins. Nothing is mutated.
 */
export function forceCompact(layout: TLayout, cols: number, compactType: ECompactType, compactor: ICompactor | null | undefined): TLayout {
  const type = compactType === CompactType.NONE ? CompactType.VERTICAL : compactType;
  return compactToLayout(layout, cols, type, compactor);
}

/** The result of duplicating an item: the layout including the copy, and the copy's id. */
export interface IDuplicateResult {
  layout: TLayout;
  id: string | number;
}

/**
 * Adds a copy of an item directly below it and returns the new layout (not yet compacted) with the copy's id, or `null` when the
 * id is unknown. The copy's id is `<id>-copy`, then `<id>-copy-2`, `<id>-copy-3` and so on, the first one no item uses yet (the
 * Vue package picks ids the same way). The `moved` flag is not copied. Nothing is mutated.
 */
export function duplicateLayoutItem(layout: TLayout, id: string | number): IDuplicateResult | null {
  const source = getLayoutItem(layout, id);
  if(!source) {
    return null;
  }
  const existingIds = new Set(layout.map(item => String(item.i)));
  let suffix = 1;
  let newId = `${id}-copy`;
  while(existingIds.has(newId)) {
    suffix += 1;
    newId = `${id}-copy-${suffix}`;
  }
  const { i: _unusedId, moved: _unusedMoved, ...rest } = source;
  const copy: ILayoutItem = { ...rest, i: newId, y: source.y + source.h };
  return { layout: [...cloneLayout(layout), copy], id: newId };
}

/** An item's size in pixels, for the resize callbacks: `[height, width]`. */
export function calcItemPixelSize(item: ILayoutItem, settings: Pick<IGridOperationSettings, 'rowHeight' | 'margin'> & { colWidth: number }): [number, number] {
  return [calcSpanPx(item.h, settings.rowHeight, settings.margin[1]), calcSpanPx(item.w, settings.colWidth, settings.margin[0])];
}
