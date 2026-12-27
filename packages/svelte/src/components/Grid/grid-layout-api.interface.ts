import type { IExportLayoutAsSvgOptions, TAlignEdge, TDistributeAxis, TLayout } from 'keystone-dashboard-layout-core';

/**
 * The methods a bound `GridLayout` instance exposes (`bind:this`). The names match the methods the Vue package exposes on its
 * component instance; the few Vue methods that belong to later stories are listed as planned in `docs/prop-parity.md`.
 *
 * Every method does nothing before the component is mounted and after it is destroyed.
 */
export interface IGridLayoutApi {
  /**
   * Compacts the layout now, even when `compactType` is `none`, updates the bound `layout`, calls `onLayoutUpdated` and returns
   * the new layout. Before mount and after destroy it changes nothing and returns the current layout.
   */
  compactNow(): TLayout;

  /** Alias for {@link IGridLayoutApi.compactNow}. */
  rearrange(): TLayout;

  /**
   * Adds a copy of an item directly below it (`<id>-copy`, `<id>-copy-2`, ...), compacts, updates the bound `layout`, calls
   * `onLayoutUpdated` and returns the id of the copy. Returns `null`, and changes nothing, for an unknown id, before mount and
   * after destroy.
   */
  duplicateItem(id: string | number): string | number | null;

  /** Goes one undo step back. Returns `false`, and changes nothing, when there is nothing to undo or `enableUndoRedo` is off. */
  undo(): boolean;

  /** Goes one step forward again. Returns `false`, and changes nothing, when there is nothing to redo or `enableUndoRedo` is off. */
  redo(): boolean;

  /** Whether {@link IGridLayoutApi.undo} would do something. */
  canUndo(): boolean;

  /** Whether {@link IGridLayoutApi.redo} would do something. */
  canRedo(): boolean;

  /** Forgets every undo and redo step. The layout itself is not changed. */
  clearHistory(): void;

  /**
   * Maximizes an item, or restores the grid when `null` is passed. An id that matches no item is ignored. Updates `maximizedItem`
   * and calls `onMaximizedItemUpdate` when the state changes.
   */
  maximize(id: string | number | null): void;

  /** Restores the maximized item to its place. Does nothing when no item is maximized. */
  restore(): void;

  /** Maximizes the item, or restores it when it is the maximized one. */
  toggleMaximize(id: string | number): void;

  /**
   * Aligns the selected items to an edge or centre of the first selected one, which does not move. Does nothing, and returns
   * `false`, for fewer than two selected items. Returns whether any item moved.
   */
  alignSelected(edge: TAlignEdge): boolean;

  /**
   * Spaces the selected items evenly along an axis between the two outermost ones. Does nothing, and returns `false`, for fewer
   * than three selected items. Returns whether any item moved.
   */
  distributeSelected(axis: TDistributeAxis): boolean;

  /** Selects an item; with `additive` it is added to the selection, otherwise it replaces it. Works only with `multiSelect` on. */
  selectItem(id: string | number, additive?: boolean): void;

  /** Removes an item from the selection. */
  deselectItem(id: string | number): void;

  /** Adds the item to the selection, or removes it when it is already selected. */
  toggleItemSelection(id: string | number): void;

  /** Clears the selection. */
  clearSelection(): void;

  /**
   * Scrolls the nearest scrollable ancestor so the item is in view, moving the least distance needed. Waits for the next DOM update
   * first, so an item added in the same handler is found. Does nothing for an id that matches no rendered item, before mount and
   * after destroy.
   */
  scrollToItem(id: string | number): Promise<void>;

  /**
   * Moves keyboard focus to the item (an item that can be moved or resized is focusable). Waits for the next DOM update first. Does
   * nothing for an id that matches no rendered item, before mount and after destroy.
   */
  focusItem(id: string | number): Promise<void>;

  /**
   * Draws the current layout as a standalone SVG string, with the grid's own column count, row height, margin and measured width
   * (each can be overridden through `options`). The output is the core exporter's, unchanged. An empty layout gives a valid, empty SVG.
   */
  exportLayoutAsSvg(options?: IExportLayoutAsSvgOptions): string;
}
