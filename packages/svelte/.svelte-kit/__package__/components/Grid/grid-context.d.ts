import type { TLayout } from 'keystone-dashboard-layout-core';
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
    /** The gesture in progress, or `null`. Set by a non-final `moveItem`/`resizeItem`, cleared by the final one. */
    readonly activeGesture: IActiveGesture | null;
    /**
     * Moves an item to a grid position. Compacts, writes the result back to the bound `layout`, and fires `onItemMove` (and, when
     * `final`, `onItemMoved` and `onLayoutUpdated`) on the grid and on the item. The drag handling calls this.
     */
    moveItem: (id: string | number, x: number, y: number, final?: boolean) => void;
    /** Resizes an item to a size in grid units. Same write-back and callback behaviour as {@link IGridContext.moveItem}. */
    resizeItem: (id: string | number, w: number, h: number, final?: boolean) => void;
    /** Registers an item's callbacks and per-item settings so the grid can use them; returns the function that unregisters them. */
    registerItem: (id: string | number, registration: () => IGridItemRegistration) => () => void;
}
/**
 * Provides the grid context to every descendant. Called once by `GridLayout` while it initialises. A nested grid calls it again,
 * which shadows the outer one for its own descendants only, so each grid has its own context.
 */
export declare function setGridContext(context: IGridContext): void;
/**
 * Reads the context of the nearest enclosing `GridLayout`. Must be called while a component initialises.
 *
 * @throws {Error} When there is no enclosing `GridLayout`.
 */
export declare function useGridContext(): IGridContext;
