import { getContext, setContext } from 'svelte';
import type { TDragActivationDistance, TLayout } from 'keystone-dashboard-layout-core';
import type { IItemGridSettings } from './grid-item-position';
import type { IGridItemRegistration } from './grid-item-props.interface';

/** The gesture in progress, if any: which item, and whether it is being dragged or resized. */
export interface IActiveGesture {
  id: string | number;
  kind: 'drag' | 'resize';
}

/**
 * What a `GridItem` reads from its parent `GridLayout`. Every field is read through a getter on the object `GridLayout` provides,
 * so a rune-based read inside a `GridItem` stays reactive: the item updates when the grid's props or layout change.
 *
 * `layout` is the grid's working copy, already bounds-corrected and compacted, so an item sees its final position at once, before
 * the grid has written it back to a bound `layout`.
 */
export interface IGridContext extends IItemGridSettings {
  /** The grid's working layout. */
  readonly layout: TLayout;
  /** The gesture in progress, or `null`. Set by `beginGesture` or a non-final `moveItem`/`resizeItem`, cleared by the final one or `endGesture`. */
  readonly activeGesture: IActiveGesture | null;
  /** Whether the grid selects items (`multiSelect`); an item only takes Space and Enter as a selection key while it is on. */
  readonly multiSelect: boolean;
  /** The grid-wide default for keeping a dragged item inside the grid's edges. */
  readonly isBounded: boolean;
  /** The grid-wide default for scrolling the nearest scrollable ancestor while an item is dragged or resized. */
  readonly autoScroll: boolean;
  /** The grid-wide default for keeping an item's width to height ratio while it is resized. */
  readonly preserveAspectRatio: boolean;
  /** The CSS scale the grid is shown at; pointer distances during a drag or resize are divided by it. */
  readonly transformScale: number;
  /** The most rows the grid may hold (`Infinity` for no limit). */
  readonly maxRows: number;
  /** Grid-wide pointer distance a drag must travel before it starts; see the core `TDragActivationDistance`. `undefined` keeps the core default. */
  readonly dragActivationDistance: TDragActivationDistance | undefined;
  /**
   * Marks a drag or resize as started, so the item's dragging/resizing state and the placeholder show at once, before the pointer
   * has crossed into another cell. A drag also captures the swap state `collisionMode: 'swap'` needs.
   */
  beginGesture: (id: string | number, kind: IActiveGesture['kind']) => void;
  /** Ends a gesture that never produced a move or resize (the pointer went down and up on the same cell). */
  endGesture: (id: string | number) => void;
  /**
   * Moves an item to a grid position. Compacts, writes the result back to the bound `layout`, and fires `onItemMove` (and, when
   * `final`, `onItemMoved` and `onLayoutUpdated`) on the grid and on the item. The drag handling calls this.
   */
  moveItem: (id: string | number, x: number, y: number, final?: boolean) => void;
  /**
   * Resizes an item to a size in grid units. Same write-back and callback behaviour as {@link IGridContext.moveItem}. A resize from
   * the left or top edge also passes the item's new `position`.
   */
  resizeItem: (id: string | number, w: number, h: number, final?: boolean, position?: { x: number; y: number }) => void;
  /** Registers an item's callbacks and per-item settings so the grid can use them; returns the function that unregisters them. */
  registerItem: (id: string | number, registration: () => IGridItemRegistration) => () => void;
  /** Whether an item is in the grid's selection (`multiSelect` on). */
  isSelected: (id: string | number) => boolean;
  /**
   * Reports a click on an item. With `multiSelect` on it updates the selection (Shift: range, Ctrl/Cmd: toggle, plain: select only
   * this one). With it off it does nothing.
   */
  itemClicked: (id: string | number, modifiers: { ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }) => void;
  /** The id of the maximized item, or `null`. An id that is no longer in the layout counts as `null`. */
  readonly maximizedItem: string | number | null;
  /** The height the maximized item fills, in pixels: the grid's own height. */
  readonly maximizedHeight: number;
  /** The grid-wide default for showing the maximize button. */
  readonly showMaximizeButton: boolean;
  /** The grid-wide default for showing the built-in close button. */
  readonly showCloseButton: boolean;
  /** Maximizes an item, or restores it when it is the maximized one. */
  toggleMaximize: (id: string | number) => void;
  /**
   * Offers a dragged item to another grid under the pointer (`allowCrossGridDrag`). Returns `true` when the other grid took it, in
   * which case the item has already left this grid and the caller must not commit the move.
   */
  dropItem: (id: string | number, clientX: number, clientY: number) => boolean;
}

/** The context key. A symbol, so it can never collide with a consumer's own context keys. */
const GRID_CONTEXT_KEY = Symbol('keystone-dashboard-layout-grid');

/**
 * Provides the grid context to every descendant. Called once by `GridLayout` while it initialises. A nested grid calls it again,
 * which shadows the outer one for its own descendants only, so each grid has its own context.
 */
export function setGridContext(context: IGridContext): void {
  setContext(GRID_CONTEXT_KEY, context);
}

/**
 * Reads the context of the nearest enclosing `GridLayout`. Must be called while a component initialises.
 *
 * @throws {Error} When there is no enclosing `GridLayout`.
 */
export function useGridContext(): IGridContext {
  const context = tryGridContext();
  if(!context) {
    throw new Error(`GridItem must be rendered inside a GridLayout.`);
  }
  return context;
}

/**
 * Reads the context of the nearest enclosing `GridLayout`, or `undefined` when there is none. For the standalone controls, which
 * work inside a grid (and then read its ARIA labels) as well as on their own. Must be called while a component initialises.
 */
export function tryGridContext(): IGridContext | undefined {
  return getContext<IGridContext | undefined>(GRID_CONTEXT_KEY);
}
