import type { Snippet } from 'svelte';
import type { THeightMode } from './grid-layout-state';
import type {
  ECompactType,
  IBreakpoints,
  IColumns,
  IGridAriaLabels,
  ICompactor,
  ICrossGridDropRejected,
  ICrossGridItemDropped,
  ILayoutItem,
  IOutsideItemDropped,
  IPositionStrategy,
  TCollisionMode,
  TDragActivationDistance,
  TLayout,
  TResizeHandle,
} from 'keystone-dashboard-layout-core';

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
  /** Fired when the container's width moves into a different breakpoint (`responsive` on). Payload: the new breakpoint and its layout. */
  onBreakpointChanged?: (breakpoint: string, layout: TLayout) => void;
  /** Fired when the selection changes (`multiSelect` on). Payload: the selected ids, in selection order. */
  onSelectionChanged?: (ids: (string | number)[]) => void;
  /** Fired when an item is maximized or restored. Payload: the maximized id, or `null` once restored. */
  onMaximizedItemUpdate?: (id: string | number | null) => void;
  /** Fired on this grid when an item from another grid was dropped into it (`allowCrossGridDrag`). Payload: the item as placed, and the grid it came from. */
  onCrossGridItemDropped?: (drop: ICrossGridItemDropped) => void;
  /** Fired on this grid when an item from another grid was dropped on it while `disableExternalDrop` is on. The source grid keeps the item. */
  onCrossGridDropRejected?: (rejection: ICrossGridDropRejected) => void;
  /**
   * Fired when something is dropped on the grid from outside (`allowOutsideDrop`) and its payload holds an item (an object with an
   * `i`). Receives the new layout item, at the cell the pointer was over and `outsideDropWidth` by `outsideDropHeight` in size, and the
   * drop itself. The grid does not add the item to the layout: the consumer decides, as in the Vue package. A drop whose payload is
   * missing or is not valid is ignored without an error.
   */
  onItemDroppedFromOutside?: (item: ILayoutItem, drop: IOutsideItemDropped) => void;
}

/**
 * Props of `GridLayout`. Names and defaults match the Vue and React packages; see `docs/prop-parity.md` for which are wired yet.
 */
export interface IGridLayoutProps extends IGridLayoutCallbacks {
  /** The layout, one entry per `GridItem`. Bindable (`bind:layout`): the grid writes the compacted layout back. Default `[]`. */
  layout?: TLayout;
  /** Number of columns. With `responsive` on it is the most columns any breakpoint may use. Default `12`. */
  colNum?: number;
  /** The most rows the grid may hold; dragged and resized items are kept inside it. Default `Infinity` (no limit). */
  maxRows?: number;
  /** Turns on responsive layouts: the breakpoint follows the container's width and sets the column count. Default `false`. */
  responsive?: boolean;
  /** Container widths, in pixels, at which each breakpoint starts. Default xxl 1600, xl 1400, lg 1200, md 996, sm 768, xs 480, xxs 0. */
  breakpoints?: IBreakpoints;
  /** Column count of each breakpoint. Default 12, 12, 12, 10, 6, 4, 2 from xxl down to xxs. */
  cols?: IColumns;
  /** The layout of each breakpoint, by breakpoint name. Bindable (`bind:layouts`): the grid stores a breakpoint's layout when it is left. Default `{}`. */
  layouts?: Record<string, TLayout>;
  /** Spreads items evenly when a layout is fitted to fewer columns. Default `false`. */
  distributeEvenly?: boolean;
  /** How a dragged item resolves a collision: `'push'` moves the other item away, `'swap'` trades places with it. Default `'push'`. */
  collisionMode?: TCollisionMode;
  /** Pointer distance, in pixels, before a drag starts: one number, or one per pointer type. Items may override it. Default: the core value (3). */
  dragActivationDistance?: TDragActivationDistance;
  /** Height of one row in pixels. Default `150`. */
  rowHeight?: number;
  /** `[horizontal, vertical]` gap between items, in pixels. Default `[10, 10]`. */
  margin?: [number, number];
  /** Grid-wide default for whether items can be dragged. Default `true`. */
  isDraggable?: boolean;
  /** Grid-wide default for whether items can be resized. Default `true`. */
  isResizable?: boolean;
  /** Keeps a dragged item inside the grid's edges while it is dragged. Items can override it. Default `false`. */
  isBounded?: boolean;
  /** Scrolls the nearest scrollable ancestor while an item is dragged or resized near its edge. Items can override it. Default `false`. */
  autoScroll?: boolean;
  /** Keeps an item's width to height ratio while it is resized. Items can override it. Default `false`. */
  preserveAspectRatio?: boolean;
  /** A move that crosses another item pushes it sideways, in the direction of the move, instead of down. Default `false`. */
  horizontalShift?: boolean;
  /** While a drag runs, the compaction does not lift an item above where it stood when the drag began, and the dragged item stays where it was dropped. Default `false`. */
  restoreOnDrag?: boolean;
  /** The CSS scale the grid is shown at (for example from a parent's `transform: scale()`); pointer distances are divided by it. Default `1`. */
  transformScale?: number;
  /** Blocks a move that would collide instead of pushing the other item away. Default `false`. */
  preventCollision?: boolean;
  /** Master interactivity switch; `false` turns dragging and resizing off grid-wide. Default `true`. */
  enableEditMode?: boolean;
  /** Sizes the container to the layout's bottom edge. Default `true`. Used only while `heightMode` is `null`. */
  autoSize?: boolean;
  /**
   * How the container is sized: `'auto'` to the layout's bottom edge, `'fixed'` no height set (your CSS decides), `'scroll'` no height
   * set and it scrolls vertically, `'fit'` fills its parent and scrolls vertically. When set it wins over `autoSize`. Default `null`.
   */
  heightMode?: THeightMode | null;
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
  /** Draws visible grid lines behind the items, sized to the columns and rows in use (`--kdl-grid-line-column-size`, `--kdl-grid-line-row-size`). Default `false`. */
  showGridLines?: boolean;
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
  /** Turns on multi-selection: modifier-click and range selection, group move and group resize. Default `false`. */
  multiSelect?: boolean;
  /** The selected item ids, in selection order; the first is the one the others align to. Bindable (`bind:selectedItems`). Default `[]`. */
  selectedItems?: (string | number)[];
  /** Turns on undo and redo of layout changes, with the Ctrl/Cmd+Z and Ctrl+Y shortcuts. Default `false`. */
  enableUndoRedo?: boolean;
  /** The most undo steps kept. Default `50`. */
  undoHistoryLimit?: number;
  /** Draws a line where the edges of the item being dragged or resized line up with another item's. Default `false`. */
  showAlignmentGuides?: boolean;
  /** Draws the gap, in columns or rows, between the item being dragged or resized and its nearest neighbours. Default `false`. */
  showSpacingGuides?: boolean;
  /** Makes a dragged item snap to the edges of other items within `snapThreshold`. Default `false`. */
  snapToGrid?: boolean;
  /** How close, in grid units, an edge must be to snap. Default `1`. */
  snapThreshold?: number;
  /** The id of the maximized item, or `null`. Bindable (`bind:maximizedItem`). Default `null`. */
  maximizedItem?: string | number | null;
  /** Gives every item a button that maximizes it and restores it. Items can override it. Default `false`. */
  showMaximizeButton?: boolean;
  /** Gives every item a close button that reports the item's `onRemoveItem`; shown only while edit mode is on and the item is not static. Items can override it. Default `false`. */
  showCloseButton?: boolean;
  /** Lets items be dragged into other grids that also have this on. Default `false`. */
  allowCrossGridDrag?: boolean;
  /** The id this grid is known by to other grids in cross-grid events. Default: a generated, unique id. */
  layoutId?: string;
  /** Refuses items dragged in from other grids; the other grid is told and keeps its item. Default `false`. */
  disableExternalDrop?: boolean;
  /** Lets things from outside the grid, dragged with the browser's own drag and drop, be dropped on it. Default `false`. */
  allowOutsideDrop?: boolean;
  /** The width, in columns, of an item dropped from outside. Default `2`. */
  outsideDropWidth?: number;
  /** The height, in rows, of an item dropped from outside. Default `2`. */
  outsideDropHeight?: number;
  /** Decides whether a drag from outside is taken; receives the drag's `DataTransfer`. Default: every drag is taken. */
  outsideDropAccept?: ((dataTransfer: DataTransfer | null) => boolean) | null;
  /** The MIME type the drop's payload is read under. Default `'text/plain'`. */
  outsideDropMimeType?: string;
  /** The grid's content: the `GridItem` components. */
  children?: Snippet;
  /**
   * Replaces the default placeholder, the dashed box shown at the cell an item being dragged or resized will land in. Receives the
   * layout entry at that cell. It is wrapped in a box that never intercepts pointer events.
   */
  placeholder?: Snippet<[ILayoutItem]>;
}
