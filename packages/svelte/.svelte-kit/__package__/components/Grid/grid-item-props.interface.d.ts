import type { Snippet } from 'svelte';
import type { ILayoutItem, TResizeHandle } from 'keystone-dashboard-layout-core';
/**
 * The optional per-item callback props of `GridItem`. They replace the item events the Vue package emits and receive the same
 * payloads. They fire for this item only, whoever moved or resized it.
 */
export interface IGridItemCallbacks {
    /** Fired continuously while this item moves. Payload: id and new grid position. */
    onMove?: (i: string | number, x: number, y: number) => void;
    /** Fired once when this item's move completes. Payload: id and final grid position. */
    onMoved?: (i: string | number, x: number, y: number) => void;
    /** Fired continuously while this item resizes. Payload: id, height and width in grid units, then in pixels. */
    onResize?: (i: string | number, h: number, w: number, hPx: number, wPx: number) => void;
    /** Fired once when this item's resize completes. Payload as for `onResize`. */
    onResized?: (i: string | number, h: number, w: number, hPx: number, wPx: number) => void;
}
/**
 * The state of an item that its snippets receive as their second argument, so content can react to it without reading the
 * grid's context itself.
 */
export interface IGridItemSnippetState {
    /** Whether the item is static. */
    isStatic: boolean;
    /** Whether the item can currently be dragged. */
    isDraggable: boolean;
    /** Whether the item can currently be resized. */
    isResizable: boolean;
    /** Whether the item is being dragged right now. */
    isDragging: boolean;
    /** Whether the item is being resized right now. */
    isResizing: boolean;
    /** Whether the item is marked as selected. */
    isSelected: boolean;
}
/**
 * Props of `GridItem`. A prop set here wins over the same setting on the layout item, which wins over the grid-wide default.
 */
export interface IGridItemProps extends IGridItemCallbacks {
    /** The id of the layout entry this item renders; must match an `i` in the grid's layout. */
    i: string | number;
    /** Overrides whether this item can be dragged. */
    isDraggable?: boolean;
    /** Overrides whether this item can be resized. */
    isResizable?: boolean;
    /** Makes this item static: it neither moves nor resizes and takes part in no collision cascade. */
    isStatic?: boolean;
    /** Overrides the item's minimum width, in grid columns. */
    minW?: number;
    /** Overrides the item's maximum width, in grid columns. */
    maxW?: number;
    /** Overrides the item's minimum height, in grid rows. */
    minH?: number;
    /** Overrides the item's maximum height, in grid rows. */
    maxH?: number;
    /** Overrides which resize handles this item gets. An empty array means none. */
    resizeHandles?: TResizeHandle[];
    /** Marks the item as selected, which adds the `kdl-grid-item--selected` class. */
    selected?: boolean;
    /** The item's header. Receives the item's layout entry and its state. When given, the body scrolls below it. */
    header?: Snippet<[ILayoutItem, IGridItemSnippetState]>;
    /** The item's body. Receives the item's layout entry and its state. */
    children?: Snippet<[ILayoutItem, IGridItemSnippetState]>;
    /** Extra class(es) on the item's root element. */
    class?: string;
}
/**
 * What a `GridItem` registers with its grid: its own callbacks and the per-item settings that win over the layout entry when
 * the grid moves or resizes it. Read through a getter, so a prop that changes later is the value used.
 */
export interface IGridItemRegistration {
    callbacks: IGridItemCallbacks;
    isStatic?: boolean;
    minW?: number;
    maxW?: number;
    minH?: number;
    maxH?: number;
}
