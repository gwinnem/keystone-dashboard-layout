import type { Snippet } from 'svelte';
import type { ILayoutItem, TDragActivationDistance, TResizeHandle } from 'keystone-dashboard-layout-core';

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
  /**
   * Fired when this item's close button is pressed (`showCloseButton`). Payload: the id. The grid does not remove the item; the
   * consumer takes it out of the layout, as with the Vue package's remove event.
   */
  onRemoveItem?: (i: string | number) => void;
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
  /** Whether the item fills the whole grid. */
  isMaximized: boolean;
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
  /** Overrides the grid's `isBounded` for this item: whether a drag keeps it inside the grid's edges. */
  isBounded?: boolean;
  /** Overrides the grid's `autoScroll` for this item. */
  autoScroll?: boolean;
  /** Overrides the grid's `preserveAspectRatio` for this item. */
  preserveAspectRatio?: boolean;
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
  /** Marks the item as selected, which adds the `kdl-grid-item--selected` class. An item in the grid's selection (`multiSelect`) is marked as well. */
  selected?: boolean;
  /** Overrides the grid's `showMaximizeButton` for this item: the button that maximizes it and restores it. */
  showMaximizeButton?: boolean;
  /** Overrides the grid's `showCloseButton` for this item: the built-in button that reports `onRemoveItem`. Only shown while edit mode is on and the item is not static. */
  showCloseButton?: boolean;
  /** CSS selector; when set, a drag can only start from an element matching it (a drag handle). Default: anywhere on the item. */
  dragAllowFrom?: string | null;
  /** CSS selector of elements a drag must not start from. Ignored when `dragAllowFrom` is set. Default `'a, button'`. */
  dragIgnoreFrom?: string | null;
  /** Pointer distance, in pixels, before a drag starts: one number, or one per pointer type. Wins over the grid-wide value. */
  dragActivationDistance?: TDragActivationDistance | null;
  /** CSS selector of elements a resize must not start from, for interactive content placed inside a handle. Default none. */
  resizeIgnoreFrom?: string | null;
  /**
   * Sizes the item's height to its content: the content is wrapped, observed, and `h` follows the wrapper's height, rounded up
   * to whole rows and kept within `minH` and `maxH`. Default `false`.
   */
  autoHeight?: boolean;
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
