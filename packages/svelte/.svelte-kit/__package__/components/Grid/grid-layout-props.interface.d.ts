import type { Snippet } from 'svelte';
import type { ECompactType, IGridAriaLabels, ICompactor, IPositionStrategy, TLayout, TResizeHandle } from 'keystone-dashboard-layout-core';
/**
 * The optional callback props of `GridLayout`. They replace the events the Vue package emits; each maps one-to-one to a core
 * event name (see `GRID_LAYOUT_CALLBACK_EVENTS`) and receives the same payload, as positional arguments. All are optional and
 * are never required for the grid to work.
 */
export interface IGridLayoutCallbacks {
    /** Fired after a layout change has settled (compaction on mount, a move or resize completing). Payload: the new layout. */
    onLayoutUpdated?: (layout: TLayout) => void;
    /** Fired continuously while an item moves. Payload: the item's id and its new grid position. */
    onItemMove?: (i: string | number, x: number, y: number) => void;
    /** Fired once when an item's move completes. Payload: the item's id and its final grid position. */
    onItemMoved?: (i: string | number, x: number, y: number) => void;
    /** Fired continuously while an item resizes. Payload: id, new height and width in grid units, then in pixels. */
    onItemResize?: (i: string | number, h: number, w: number, hPx: number, wPx: number) => void;
    /** Fired once when an item's resize completes. Payload as for `onItemResize`. */
    onItemResized?: (i: string | number, h: number, w: number, hPx: number, wPx: number) => void;
}
/**
 * Props of `GridLayout`. Names and defaults match the Vue and React packages; see `docs/prop-parity.md` for which are wired yet.
 */
export interface IGridLayoutProps extends IGridLayoutCallbacks {
    /** The layout, one entry per `GridItem`. Bindable (`bind:layout`): the grid writes the compacted layout back. Default `[]`. */
    layout?: TLayout;
    /** Number of columns. Default `12`. */
    colNum?: number;
    /** Height of one row in pixels. Default `150`. */
    rowHeight?: number;
    /** `[horizontal, vertical]` gap between items, in pixels. Default `[10, 10]`. */
    margin?: [number, number];
    /** Grid-wide default for whether items can be dragged. Default `true`. */
    isDraggable?: boolean;
    /** Grid-wide default for whether items can be resized. Default `true`. */
    isResizable?: boolean;
    /** Blocks a move that would collide instead of pushing the other item away. Default `false`. */
    preventCollision?: boolean;
    /** Master interactivity switch; `false` turns dragging and resizing off grid-wide. Default `true`. */
    enableEditMode?: boolean;
    /** Sizes the container to the layout's bottom edge. Default `true`. */
    autoSize?: boolean;
    /** Positions items with CSS transforms (`true`) or `top`/`left` (`false`). Default `true`. */
    useCssTransforms?: boolean;
    /** A custom positioning strategy; wins over `useCssTransforms` when set. Default `null`. */
    positionStrategy?: IPositionStrategy | null;
    /** Which built-in compaction strategy applies. Default `ECompactType.VERTICAL`. */
    compactType?: ECompactType;
    /** A custom compactor; wins over `compactType` when set. Default `null`. */
    compactor?: ICompactor | null;
    /** Which resize handles items get. Default all eight. */
    resizeHandles?: TResizeHandle[];
    /** Draws visible resize-handle affordances. Default `false`. */
    showResizeHandles?: boolean;
    /** CSS colour of the visible resize handles. Default `'rgb(94 94 94 / 45%)'`. */
    resizeHandleColor?: string;
    /** Mirrors the grid right-to-left. Default `false`. */
    isMirrored?: boolean;
    /** Border radius in pixels, applied when `useBorderRadius` is on. Default `10`. */
    borderRadiusPx?: number;
    /** Applies `borderRadiusPx` to items. Default `false`. */
    useBorderRadius?: boolean;
    /** Duration of item position/size transitions, in milliseconds. Default `200`. */
    transitionDurationMs?: number;
    /** CSS timing function of item transitions. Default `'ease'`. */
    transitionTimingFunction?: string;
    /** Grid-wide override of the localisable ARIA strings. */
    ariaLabels?: IGridAriaLabels;
    /** Extra class(es) on the grid's root element. */
    class?: string;
    /** The grid's content: the `GridItem` components. */
    children?: Snippet;
}
