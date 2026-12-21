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
    liveRect?: {
        horizontal: number;
        top: number;
        width: number;
        height: number;
    };
}
/**
 * Converts a live drag/resize rectangle to the pixel box the position strategy takes. Width and height never go below 0, since a
 * pointer dragged past the opposite edge would otherwise give a negative size.
 */
export declare function liveRectToPixelBox(rect: {
    horizontal: number;
    top: number;
    width: number;
    height: number;
}, rtl: boolean): IItemPixelBox;
/** The fully resolved state of one item: what it may do, how it is laid out, and what its element looks like. */
export interface IItemState {
    box: IItemGridBox;
    isStatic: boolean;
    isDraggable: boolean;
    isResizable: boolean;
    isDragging: boolean;
    isResizing: boolean;
    isSelected: boolean;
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
export declare function unknownItemMessage(id: string | number): string;
/** Finds a layout entry by id, or `undefined` when there is none. */
export declare function findLayoutItem(layout: TLayout, id: string | number): ILayoutItem | undefined;
/**
 * Fits an item to the grid: the width is at least one column and at most all of them, the height at least one row, and the item
 * stays inside the columns and never above row 0. An item placed outside the container is therefore pulled back in, not lost.
 */
export declare function fitItemToGrid(item: ILayoutItem, colNum: number): IItemGridBox;
/**
 * An item's size in pixels along one axis: `units` cells of `cellSize` plus the margins between them. Same arithmetic as the
 * React package. It does not use the core `calcGridItemWH`, which throws for a non-positive cell size, because the grid is
 * seeded with a small width before it is measured and that makes the column width negative for a moment.
 */
export declare function calcSpanPx(units: number, cellSize: number, marginPx: number): number;
/**
 * The pixel position of an item inside the container: the same arithmetic as the React package, built on the core column-width
 * helper. `rtl` puts the horizontal offset in `right` instead of `left`.
 */
export declare function calcItemPixelBox(box: IItemGridBox, settings: IItemPositionSettings, rtl: boolean): IItemPixelBox;
/** Converts a camelCase style key to its CSS property name (`WebkitTransform` → `-webkit-transform`, `msTransform` → `-ms-transform`). */
export declare function toCssProperty(key: string): string;
/** Serialises a style object, as a positioning strategy returns it, into an inline `style` string. */
export declare function styleToString(style: Record<string, string | number>): string;
/** The id of the element holding an item's keyboard instructions, for `aria-describedby`. */
export declare function instructionsId(id: string | number): string;
/**
 * Resolves everything an item needs to render. A setting is taken from the `GridItem` prop first, then from the layout entry,
 * then from the grid-wide default. An item is only draggable or resizable when it is not static and edit mode is on.
 */
export declare function resolveItemState(item: ILayoutItem, overrides: IItemOverrides, grid: IItemGridSettings): IItemState;
