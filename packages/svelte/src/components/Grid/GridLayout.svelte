<script lang="ts">
  /**
   * The grid container. Validates and compacts the bound `layout`, measures its own width, sizes itself to the layout, and
   * provides the context its `GridItem` children read. All the logic lives in the core package and in the plain `.ts` modules
   * next to this file; this component only wires it to Svelte's reactivity.
   */
  import { ECompactType, calcColWidth, createSwapDragState, exportLayoutAsSvg as exportSvg, getLayoutItem, getPositionStrategy, readOutsideDropPayload } from 'keystone-dashboard-layout-core';
  import type { IExportLayoutAsSvgOptions, ILayoutItem, IOutsideItemDropped, ISwapDragState, TAlignEdge, TDistributeAxis, TLayout } from 'keystone-dashboard-layout-core';
  // The cross-grid registry is deliberately not in the core barrel (it is a shared singleton); every package imports it from this subpath.
  import { findCrossGridZoneAt, registerCrossGridZone } from 'keystone-dashboard-layout-core/gridlayout/helpers/cross-grid-registry';
  import { tick, untrack } from 'svelte';
  import { setGridContext } from './grid-context';
  import type { IActiveGesture, IGridContext } from './grid-context';
  import { dispatchItemMove, dispatchItemResize } from './grid-callbacks';
  import { alignSelection, distributeSelection } from './grid-align';
  import type { IAlignSettings } from './grid-align';
  import { elementRect, generateLayoutId, placeDroppedItem, removeLayoutItem, routeDrop } from './grid-cross-grid';
  import { NO_GUIDES, alignmentGuideStyle, computeGuides, snapPosition, spacingIndicatorView } from './grid-guides';
  import type { IGuideSet, IGuideSettings } from './grid-guides';
  import { captureStartPositions, captureStartSizes } from './grid-group';
  import type { TStartPositions, TStartSizes } from './grid-group';
  import { DEFAULT_UNDO_HISTORY_LIMIT, EMPTY_HISTORY, canRedo as historyCanRedo, canUndo as historyCanUndo, redoStep, trackLayoutChange, undoStep } from './grid-history';
  import type { IHistoryStep, ITrackedHistory } from './grid-history';
  import { shouldClearSelection } from './grid-keyboard';
  import { effectiveMaximized, nextMaximized, resolveKeyboardAction } from './grid-maximize';
  import { OUTSIDE_DROP_PLACEHOLDER_ID, buildOutsideDropItem, createOutsideDropController } from './grid-outside-drop';
  import type { IOutsideDropBox } from './grid-outside-drop';
  import {
    EMPTY_SELECTION,
    applyItemClick,
    clearSelection as clearSelectionState,
    deselectItem as deselectItemState,
    isBackgroundClick,
    pruneSelection,
    sameIds,
    selectItem as selectItemState,
    toggleItem as toggleItemState,
  } from './grid-selection';
  import type { ISelectionState, ISelectionUpdate, TItemId } from './grid-selection';
  import { calcItemPixelBox, findLayoutItem, fitItemToGrid, styleToString } from './grid-item-position';
  import type { IGridItemRegistration } from './grid-item-props.interface';
  import type { IGridLayoutProps } from './grid-layout-props.interface';
  import { DEFAULT_BREAKPOINTS, DEFAULT_COLUMNS, resolveColumns, switchBreakpointLayout } from './grid-responsive';
  import { findStaticConflicts, staticConflictMessage } from './grid-static-conflicts';
  import {
    SEED_CONTAINER_WIDTH,
    applyMove,
    applyResize,
    assertValidLayout,
    buildRootClass,
    buildRootStyle,
    calcContainerHeight,
    calcGridLineSizes,
    calcItemPixelSize,
    compactToLayout,
    duplicateLayoutItem,
    forceCompact,
    layoutsEqual,
  } from './grid-layout-state';
  import type { IDragFloor, IGridOperationSettings, TPositionsBeforeDrag } from './grid-layout-state';

  let {
    layout = $bindable([]),
    colNum = 12,
    maxRows = Infinity,
    responsive = false,
    breakpoints = DEFAULT_BREAKPOINTS,
    cols = DEFAULT_COLUMNS,
    layouts = $bindable({}),
    distributeEvenly = false,
    collisionMode = 'push',
    dragActivationDistance,
    rowHeight = 150,
    margin = [10, 10],
    isDraggable = true,
    isResizable = true,
    isBounded = false,
    autoScroll = false,
    preserveAspectRatio = false,
    horizontalShift = false,
    restoreOnDrag = false,
    transformScale = 1,
    preventCollision = false,
    enableEditMode = true,
    autoSize = true,
    heightMode = null,
    useCssTransforms = true,
    positionStrategy = null,
    compactType = ECompactType.VERTICAL,
    compactor = null,
    resizeHandles = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'],
    showResizeHandles = false,
    resizeHandleColor = 'rgb(94 94 94 / 45%)',
    showGridLines = false,
    isMirrored = false,
    borderRadiusPx = 10,
    useBorderRadius = false,
    transitionDurationMs = 200,
    transitionTimingFunction = 'ease',
    ariaLabels,
    multiSelect = false,
    selectedItems = $bindable([]),
    enableUndoRedo = false,
    undoHistoryLimit = DEFAULT_UNDO_HISTORY_LIMIT,
    showAlignmentGuides = false,
    showSpacingGuides = false,
    snapToGrid = false,
    snapThreshold = 1,
    maximizedItem = $bindable(null),
    showMaximizeButton = false,
    showCloseButton = false,
    allowCrossGridDrag = false,
    layoutId,
    disableExternalDrop = false,
    allowOutsideDrop = false,
    outsideDropWidth = 2,
    outsideDropHeight = 2,
    outsideDropAccept = null,
    outsideDropMimeType = 'text/plain',
    class: className,
    onLayoutUpdated,
    onItemMove,
    onItemMoved,
    onItemResize,
    onItemResized,
    onBreakpointChanged,
    onSelectionChanged,
    onMaximizedItemUpdate,
    onCrossGridItemDropped,
    onCrossGridDropRejected,
    onItemDroppedFromOutside,
    children,
    placeholder,
  }: IGridLayoutProps = $props();

  /** The grid's root element; `null` until it is rendered. */
  let rootElement = $state<HTMLElement | null>(null);
  /** The measured width of the root element; `0` until it has been measured (and in environments without layout). */
  let measuredWidth = $state(0);
  /** The measured height of the root element; `0` until it has been measured. */
  let measuredHeight = $state(0);
  const containerWidth = $derived(measuredWidth > 0 ? measuredWidth : SEED_CONTAINER_WIDTH);
  /**
   * The active breakpoint and the column count in use. Until the width is measured the grid is not responsive yet, so no breakpoint
   * is resolved against the seed width (which would always give the smallest one).
   */
  const resolved = $derived(measuredWidth > 0 ? resolveColumns(responsive, colNum, breakpoints, cols, measuredWidth) : { breakpoint: null, cols: colNum });
  /** The column count every calculation uses: `colNum`, or the active breakpoint's count (capped at `colNum`) when responsive. */
  const effectiveCols = $derived(resolved.cols);

  /**
   * Whether the grid has been measured and has painted its items at their measured positions. Until then the root carries
   * `data-kdl-settling`, which switches the item transitions off: the items are first drawn against the seed width, and without
   * this they would visibly animate from those positions to the measured ones.
   */
  let settled = $state(false);

  // Once the width is known, wait two animation frames before ending the settling state. The first frame paints the items at the
  // measured positions with transitions off; ending it in the same frame as the measurement would still animate, because the
  // browser compares the new styles against the ones it last computed (the seed ones).
  $effect(() => {
    if(measuredWidth <= 0 || settled) {
      return;
    }
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        settled = true;
      });
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  });

  // Fail at once, while the component initialises, for a layout that is invalid from the start; the derived below keeps
  // checking every later change.
  assertValidLayout(layout);

  /** The layout after validation; reading it throws the core validator's message for an invalid layout. */
  const validLayout = $derived.by((): TLayout => {
    assertValidLayout(layout);
    return layout;
  });
  /** The working layout every item reads: bounds-corrected and compacted, never mutating the bound one. */
  const workingLayout = $derived(compactToLayout(validLayout, effectiveCols, compactType, compactor, dragFloor()));
  const containerHeight = $derived(calcContainerHeight(workingLayout, rowHeight, margin));
  const strategy = $derived(positionStrategy ?? getPositionStrategy(useCssTransforms));
  /** The pitch of the grid lines; `undefined` while `showGridLines` is off, so the custom properties are only set when used. */
  const gridLineSizes = $derived(showGridLines ? calcGridLineSizes(containerWidth, effectiveCols, rowHeight, margin) : undefined);

  // Writes the compacted layout back to the bound `layout` once it differs, then tells the consumer. The write makes the next
  // compaction a no-op, so this settles after one pass.
  $effect(() => {
    if(!layoutsEqual(layout, workingLayout)) {
      layout = workingLayout;
      onLayoutUpdated?.(workingLayout);
    }
  });

  /** The static-conflict warning last logged; plain, so the same problem is reported once, not on every layout change. */
  let lastConflictMessage = '';
  // Two static items on the same cells cannot be moved apart, so say so (once per distinct problem) instead of leaving them silently
  // overlapped.
  $effect(() => {
    const message = staticConflictMessage(findStaticConflicts(validLayout));
    if(message !== '' && message !== lastConflictMessage) {
      console.warn(message);
    }
    lastConflictMessage = message;
  });

  /**
   * The undo and redo stacks, and the layout they were last brought up to date with. Plain, not reactive: nothing renders from it,
   * and the methods that read it are called on demand.
   */
  let tracked: ITrackedHistory = { history: EMPTY_HISTORY, snapshot: null };

  /** The breakpoint the layout was last switched to; plain, since only the effect below reads it. */
  let lastBreakpoint: string | null = null;
  // When the container moves into another breakpoint, store the layout being left and switch to the entered breakpoint's own
  // layout, or one generated from the nearest larger breakpoint. Runs for the first resolved breakpoint as well, like the Vue
  // package, so a bound `layouts` is filled from the start.
  $effect(() => {
    const to = resolved.breakpoint;
    if(to === null || to === lastBreakpoint) {
      if(to === null) {
        lastBreakpoint = null;
      }
      return;
    }
    untrack(() => {
      const result = switchBreakpointLayout({ layout, layouts, breakpoints, from: lastBreakpoint, to, cols: effectiveCols, compactType, distributeEvenly });
      lastBreakpoint = to;
      layouts = result.layouts;
      layout = result.layout;
      // A layout of another breakpoint is not an edit of this one, so the history starts over.
      tracked = { history: EMPTY_HISTORY, snapshot: null };
      onBreakpointChanged?.(to, result.layout);
      onLayoutUpdated?.(result.layout);
    });
  });

  /**
   * The registration getter of every mounted item, by id. Deliberately a plain `Map`, not a `SvelteMap`: nothing renders from it,
   * it is only read when a move or resize is handled, and items register while the grid is still rendering, where writing to a
   * reactive collection is not allowed.
   */
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- a non-reactive registry, see above
  const registrations = new Map<string | number, () => IGridItemRegistration>();
  /** The gesture in progress; set by a non-final move/resize, cleared by the final one. */
  let activeGesture = $state<IActiveGesture | null>(null);

  /** What `collisionMode: 'swap'` needs across the ticks of one drag; created when the drag begins, dropped when it ends. */
  let swapState: ISwapDragState | undefined;
  /** Where the selected items stood when a group move began; `undefined` for an ordinary drag. */
  let groupMoveStarts: TStartPositions | undefined;
  /** How large the selected items were when a group resize began; `undefined` for an ordinary resize. */
  let groupResizeStarts: TStartSizes | undefined;
  /** Where every item stood when a drag began, kept only while `restoreOnDrag` is on; `undefined` outside a drag. */
  let positionsBeforeDrag: TPositionsBeforeDrag | undefined;
  /** The item being dragged while `positionsBeforeDrag` is kept; the compaction holds it where it is. */
  let draggedBeforeDrop: string | number | undefined;

  /**
   * The floor the compaction of the working layout keeps while a `restoreOnDrag` drag runs, or `undefined` outside one. Read when the
   * working layout is worked out again, which every move of the drag causes by writing a new layout, so a layout the drag wrote is
   * not compacted without it.
   */
  function dragFloor(): IDragFloor | undefined {
    return positionsBeforeDrag !== undefined && draggedBeforeDrop !== undefined ? { minPositions: positionsBeforeDrag, anchorId: draggedBeforeDrop } : undefined;
  }

  // ---- Selection -----------------------------------------------------------------------------------------------------------

  /** The selection and the anchor of the next range. Replaced as a whole, never changed in place. */
  let selection = $state.raw<ISelectionState>(EMPTY_SELECTION);

  /** Makes an update the current selection, mirrors it to the bound `selectedItems` and, when it changed, tells the consumer. */
  function commitSelection(update: ISelectionUpdate): void {
    selection = update.state;
    selectedItems = [...update.state.ids];
    if(update.changed) {
      onSelectionChanged?.([...update.state.ids]);
    }
  }

  // A change made from outside, through the bound `selectedItems`, becomes the selection (no callback: the consumer made it).
  $effect(() => {
    const external = selectedItems;
    untrack(() => {
      if(!sameIds(external, selection.ids)) {
        selection = { ids: [...external], anchor: selection.anchor };
      }
    });
  });

  // An item that leaves the layout leaves the selection; a layout that is replaced clears it.
  $effect(() => {
    const current = workingLayout;
    untrack(() => {
      if(selection.ids.length === 0) {
        return;
      }
      const update = pruneSelection(selection, current);
      if(update.changed) {
        commitSelection(update);
      }
    });
  });

  /** Whether an item is in the selection; always `false` with `multiSelect` off. */
  function isSelected(id: TItemId): boolean {
    return multiSelect && selection.ids.includes(id);
  }

  /** Reports a click on an item; see {@link IGridContext.itemClicked}. */
  function itemClicked(id: TItemId, modifiers: { ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }): void {
    const update = applyItemClick(selection, { i: id, ...modifiers }, workingLayout, multiSelect);
    if(update) {
      commitSelection(update);
    }
  }

  /** A click on the grid's own background (not on an item) clears the selection. */
  function onRootClick(event: MouseEvent): void {
    if(isBackgroundClick(multiSelect, event.target, event.currentTarget)) {
      commitSelection(clearSelectionState(selection));
    }
  }

  // ---- Guides --------------------------------------------------------------------------------------------------------------

  /** The guides being drawn, and the item they were worked out for. Replaced as a whole. */
  let guideState = $state.raw<{ set: IGuideSet; active: ILayoutItem | null }>({ set: NO_GUIDES, active: null });
  /** What the guide positions are drawn from. */
  const guideSettings = $derived<IGuideSettings>({ colNum: effectiveCols, rowHeight, margin, containerWidth, rtl: isMirrored });
  /** The spacing badges to draw, each with the key that identifies it; empty while no gesture shows guides. */
  const spacingBadges = $derived.by(() => {
    const active = guideState.active;
    if(!active) {
      return [];
    }
    return guideState.set.spacing.map(indicator => ({
      key: `${indicator.axis}-${indicator.gapStart}-${indicator.gapEnd}`,
      badge: spacingIndicatorView(indicator, active, guideSettings),
    }));
  });

  /** Removes every guide; does nothing when there are none, so an idle grid does not re-render. */
  function clearGuides(): void {
    if(guideState.active !== null) {
      guideState = { set: NO_GUIDES, active: null };
    }
  }

  /** Shows the guides for an item at its new place, or removes them when the gesture is over or neither kind is switched on. */
  function updateGuides(next: TLayout, active: ILayoutItem, final: boolean): void {
    if(final || (!showAlignmentGuides && !showSpacingGuides)) {
      clearGuides();
      return;
    }
    guideState = { set: computeGuides(next, active, showAlignmentGuides, showSpacingGuides), active };
  }

  // ---- Gestures ------------------------------------------------------------------------------------------------------------

  /** Ends all the state a gesture keeps: the swap state, the group starts and the guides. */
  function resetGestureState(): void {
    swapState = undefined;
    groupMoveStarts = undefined;
    groupResizeStarts = undefined;
    positionsBeforeDrag = undefined;
    draggedBeforeDrop = undefined;
    clearGuides();
  }

  /** Tracks the gesture state for one move/resize call. */
  function trackGesture(id: string | number, kind: IActiveGesture['kind'], final: boolean): void {
    activeGesture = final ? null : { id, kind };
    if(final) {
      resetGestureState();
    }
  }

  /** Marks a drag or resize as started; see {@link IGridContext.beginGesture}. */
  function beginGesture(id: string | number, kind: IActiveGesture['kind']): void {
    activeGesture = { id, kind };
    const entry = kind === 'drag' ? getLayoutItem(workingLayout, id) : undefined;
    swapState = entry ? createSwapDragState(entry) : undefined;
    // Pressing on one of several selected items moves (or resizes) the whole selection with it.
    const grouped = multiSelect && selection.ids.length > 1 && selection.ids.includes(id);
    groupMoveStarts = grouped && kind === 'drag' ? captureStartPositions(workingLayout, selection.ids) : undefined;
    groupResizeStarts = grouped && kind === 'resize' ? captureStartSizes(workingLayout, selection.ids) : undefined;
    positionsBeforeDrag = restoreOnDrag && kind === 'drag' ? Object.fromEntries(workingLayout.map(entry => [entry.i, { x: entry.x, y: entry.y }])) : undefined;
    draggedBeforeDrop = positionsBeforeDrag === undefined ? undefined : id;
  }

  /** Ends a gesture that never changed anything; see {@link IGridContext.endGesture}. Another item's gesture is left alone. */
  function endGesture(id: string | number): void {
    if(activeGesture?.id === id) {
      activeGesture = null;
      resetGestureState();
    }
  }

  function operationSettings(): IGridOperationSettings {
    return { colNum: effectiveCols, rowHeight, margin, containerWidth, preventCollision, compactType, compactor, maxRows, collisionMode, horizontalShift, minPositions: positionsBeforeDrag };
  }

  function moveItem(id: string | number, x: number, y: number, final = false): void {
    const registration = registrations.get(id)?.();
    let targetX = x;
    let targetY = y;
    const entry = snapToGrid ? getLayoutItem(workingLayout, id) : undefined;
    if(entry) {
      ({ x: targetX, y: targetY } = snapPosition(workingLayout, { ...entry, x, y }, snapThreshold));
    }
    const result = applyMove(workingLayout, id, targetX, targetY, operationSettings(), registration ?? {}, swapState, groupMoveStarts);
    if(!result) {
      return;
    }
    updateGuides(result.layout, result.item, final);
    trackGesture(id, 'drag', final);
    layout = result.layout;
    dispatchItemMove({ id, x: result.item.x, y: result.item.y, final }, { onItemMove, onItemMoved }, registration?.callbacks);
    if(final) {
      onLayoutUpdated?.(result.layout);
    }
  }

  function resizeItem(id: string | number, w: number, h: number, final = false, position?: { x: number; y: number }): void {
    const registration = registrations.get(id)?.();
    // A resize never reads the drag's starting positions.
    const result = applyResize(workingLayout, id, w, h, { ...operationSettings(), minPositions: undefined }, registration ?? {}, position, groupResizeStarts);
    if(!result) {
      return;
    }
    updateGuides(result.layout, result.item, final);
    trackGesture(id, 'resize', final);
    layout = result.layout;
    const colWidth = calcColWidth(containerWidth, margin[0], effectiveCols);
    const [hPx, wPx] = calcItemPixelSize(result.item, { rowHeight, margin, colWidth });
    dispatchItemResize({ id, h: result.item.h, w: result.item.w, hPx, wPx, final }, { onItemResize, onItemResized }, registration?.callbacks);
    if(final) {
      onLayoutUpdated?.(result.layout);
    }
  }

  // ---- Lifetime ------------------------------------------------------------------------------------------------------------

  /**
   * Whether the component is mounted. The exported methods do nothing before mount and after destroy, so a stray call from the
   * consumer (a late timer, a click handler that outlives the grid) can never write to a layout this grid no longer owns.
   */
  let alive = false;
  $effect(() => {
    alive = true;
    return () => {
      alive = false;
    };
  });

  /** Writes a changed layout to the bound `layout` and tells the consumer. Returns whether there was a change to write. */
  function applyLayoutChange(next: TLayout | null): boolean {
    if(!next) {
      return false;
    }
    layout = next;
    onLayoutUpdated?.(next);
    return true;
  }

  // ---- Undo and redo -------------------------------------------------------------------------------------------------------

  // Follows the layout and turns every change into one undo point. Nothing is recorded while a gesture runs, so a whole drag or
  // resize ends as a single point; changes that do not come from a gesture (compact, duplicate, align, an edit from outside) are
  // recorded as they happen. Switched off, the history is dropped.
  $effect(() => {
    const current = workingLayout;
    const running = activeGesture !== null;
    const enabled = enableUndoRedo;
    const limit = undoHistoryLimit;
    untrack(() => {
      if(!enabled) {
        tracked = { history: EMPTY_HISTORY, snapshot: null };
        return;
      }
      if(!running) {
        tracked = trackLayoutChange(tracked, current, limit);
      }
    });
  });

  /** Shows the layout an undo or redo went to, and keeps it out of the history it just came from. */
  function applyHistoryStep(step: IHistoryStep): void {
    const restored = compactToLayout(step.layout, effectiveCols, compactType, compactor);
    tracked = { history: step.history, snapshot: restored };
    applyLayoutChange(restored);
  }

  /** Goes one step back; see {@link IGridLayoutApi.undo}. */
  export function undo(): boolean {
    const step = alive && enableUndoRedo ? undoStep(tracked.history, workingLayout) : null;
    if(!step) {
      return false;
    }
    applyHistoryStep(step);
    return true;
  }

  /** Goes one step forward; see {@link IGridLayoutApi.redo}. */
  export function redo(): boolean {
    const step = alive && enableUndoRedo ? redoStep(tracked.history, workingLayout) : null;
    if(!step) {
      return false;
    }
    applyHistoryStep(step);
    return true;
  }

  /** Whether {@link undo} would do something. */
  export function canUndo(): boolean {
    return alive && enableUndoRedo && historyCanUndo(tracked.history);
  }

  /** Whether {@link redo} would do something. */
  export function canRedo(): boolean {
    return alive && enableUndoRedo && historyCanRedo(tracked.history);
  }

  /** Forgets every undo and redo step, keeping the layout. */
  export function clearHistory(): void {
    tracked = { history: EMPTY_HISTORY, snapshot: tracked.snapshot };
  }

  // ---- Maximize ------------------------------------------------------------------------------------------------------------

  /** The item that is maximized: the requested id, unless the layout no longer has it. */
  const maximized = $derived(effectiveMaximized(workingLayout, maximizedItem));
  /** The height the maximized item fills: the grid's own height. */
  const maximizedHeight = $derived(measuredHeight > 0 ? measuredHeight : containerHeight);

  /** Maximizes an item or restores the grid, and tells the consumer when that changes anything. */
  function setMaximized(next: TItemId | null): void {
    const resolvedId = effectiveMaximized(workingLayout, next);
    if(resolvedId === maximizedItem) {
      return;
    }
    maximizedItem = resolvedId;
    onMaximizedItemUpdate?.(resolvedId);
  }

  // A maximized id that has left the layout (the item was removed, another layout was loaded) must not hide everything.
  $effect(() => {
    if(maximizedItem !== null && maximized === null) {
      untrack(() => {
        maximizedItem = null;
        onMaximizedItemUpdate?.(null);
      });
    }
  });

  /** Maximizes an item, or restores the grid for `null`; see {@link IGridLayoutApi.maximize}. */
  export function maximize(id: TItemId | null): void {
    if(alive) {
      setMaximized(id);
    }
  }

  /** Restores the maximized item; see {@link IGridLayoutApi.restore}. */
  export function restore(): void {
    if(alive) {
      setMaximized(null);
    }
  }

  /** Maximizes an item, or restores it when it is the maximized one. */
  export function toggleMaximize(id: TItemId): void {
    if(alive) {
      setMaximized(nextMaximized(maximized, id));
    }
  }

  // ---- Keyboard ------------------------------------------------------------------------------------------------------------

  /**
   * Ctrl/Cmd+Z undoes, Ctrl/Cmd+Shift+Z and Ctrl+Y redo, Escape restores a maximized item. Escape with nothing to restore clears the
   * selection, the keyboard equivalent of a click on the grid's background.
   */
  function onRootKeydown(event: KeyboardEvent): void {
    const action = resolveKeyboardAction(event, enableUndoRedo, maximized !== null);
    if(action === 'restore') {
      restore();
    } else if(action === null) {
      if(shouldClearSelection(event, multiSelect, selection.ids.length > 0)) {
        commitSelection(clearSelectionState(selection));
      }
    } else {
      // The browser's own undo would otherwise act on whatever has focus.
      event.preventDefault();
      if(action === 'undo') {
        undo();
      } else {
        redo();
      }
    }
  }

  // ---- Methods -------------------------------------------------------------------------------------------------------------

  /** What an align or a distribute needs from the grid. */
  function alignSettings(): IAlignSettings {
    return { colNum: effectiveCols, preventCollision, compactType, compactor };
  }

  /**
   * Compacts the layout now, even when `compactType` is `none` (that only switches off the automatic compaction while dragging
   * and resizing). Updates the bound `layout`, calls `onLayoutUpdated` and returns the new layout. Before mount and after destroy
   * it changes nothing and returns the current layout.
   */
  export function compactNow(): TLayout {
    if(!alive) {
      return workingLayout;
    }
    const next = forceCompact(workingLayout, effectiveCols, compactType, compactor);
    applyLayoutChange(next);
    return next;
  }

  /** Alias for `compactNow()`, under the name the Vue package also exposes. */
  export function rearrange(): TLayout {
    return compactNow();
  }

  /**
   * Adds a copy of an item directly below it, compacts, updates the bound `layout`, calls `onLayoutUpdated` and returns the id of
   * the copy (`<id>-copy`, `<id>-copy-2`, ...). Returns `null`, and changes nothing, for an unknown id, before mount and after
   * destroy.
   */
  export function duplicateItem(id: string | number): string | number | null {
    if(!alive) {
      return null;
    }
    const duplicate = duplicateLayoutItem(workingLayout, id);
    if(!duplicate) {
      return null;
    }
    applyLayoutChange(forceCompact(duplicate.layout, effectiveCols, compactType, compactor));
    return duplicate.id;
  }

  /**
   * The element of the item with this id, found inside this grid only (an id reused in another grid is never matched). Only called while
   * the grid is alive, when its root element is bound.
   */
  function findItemElement(id: TItemId): HTMLElement | null {
    const wanted = String(id);
    return Array.from((rootElement as HTMLElement).querySelectorAll<HTMLElement>('[data-grid-item-id]')).find(element => element.getAttribute('data-grid-item-id') === wanted) ?? null;
  }

  /** Scrolls an item into view; see {@link IGridLayoutApi.scrollToItem}. */
  export async function scrollToItem(id: TItemId): Promise<void> {
    // Wait for the DOM, so an item that was added in the same handler is found.
    await tick();
    if(alive) {
      findItemElement(id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }

  /** Moves keyboard focus to an item; see {@link IGridLayoutApi.focusItem}. */
  export async function focusItem(id: TItemId): Promise<void> {
    await tick();
    if(alive) {
      findItemElement(id)?.focus();
    }
  }

  /** Draws the current layout as SVG; see {@link IGridLayoutApi.exportLayoutAsSvg}. */
  export function exportLayoutAsSvg(options: IExportLayoutAsSvgOptions = {}): string {
    return exportSvg(workingLayout, { colNum: effectiveCols, rowHeight, margin, containerWidth, ...options });
  }

  /** Aligns the selected items; see {@link IGridLayoutApi.alignSelected}. */
  export function alignSelected(edge: TAlignEdge): boolean {
    return alive && multiSelect && applyLayoutChange(alignSelection(workingLayout, selection.ids, edge, alignSettings()));
  }

  /** Spaces the selected items evenly; see {@link IGridLayoutApi.distributeSelected}. */
  export function distributeSelected(axis: TDistributeAxis): boolean {
    return alive && multiSelect && applyLayoutChange(distributeSelection(workingLayout, selection.ids, axis, alignSettings()));
  }

  /** Selects an item; see {@link IGridLayoutApi.selectItem}. */
  export function selectItem(id: TItemId, additive = false): void {
    if(alive && multiSelect) {
      commitSelection(selectItemState(selection, id, additive));
    }
  }

  /** Removes an item from the selection. */
  export function deselectItem(id: TItemId): void {
    if(alive && multiSelect) {
      commitSelection(deselectItemState(selection, id));
    }
  }

  /** Adds the item to the selection, or removes it when it is selected. */
  export function toggleItemSelection(id: TItemId): void {
    if(alive && multiSelect) {
      commitSelection(toggleItemState(selection, id));
    }
  }

  /** Clears the selection. */
  export function clearSelection(): void {
    if(alive && multiSelect) {
      commitSelection(clearSelectionState(selection));
    }
  }

  function registerItem(id: string | number, registration: () => IGridItemRegistration): () => void {
    registrations.set(id, registration);
    return () => {
      registrations.delete(id);
    };
  }

  // ---- Cross-grid drag -----------------------------------------------------------------------------------------------------

  /** Used when no `layoutId` is given. Created once per grid, so the id stays the same for the grid's whole life. */
  const generatedLayoutId = generateLayoutId();
  const effectiveLayoutId = $derived(layoutId ?? generatedLayoutId);

  // While `allowCrossGridDrag` is on, this grid is known to the registry, so other grids can drop items into it. Turning it off, or
  // destroying the grid, unregisters it, so no stale entry stays behind.
  $effect(() => {
    if(!allowCrossGridDrag) {
      return;
    }
    return registerCrossGridZone({
      layoutId: effectiveLayoutId,
      isExternalDropDisabled: () => disableExternalDrop,
      getRect: () => elementRect(rootElement),
      acceptDrop: (item, sourceLayoutId) => {
        const placed = placeDroppedItem(workingLayout, item, effectiveCols, compactType, compactor);
        applyLayoutChange(placed.layout);
        onCrossGridItemDropped?.({ item: placed.item, sourceLayoutId });
      },
      rejectDrop: (itemId, sourceLayoutId) => {
        onCrossGridDropRejected?.({ itemId, sourceLayoutId });
      },
    });
  });

  /** Offers a dragged item to the grid under the pointer; see {@link IGridContext.dropItem}. */
  function dropItem(id: string | number, clientX: number, clientY: number): boolean {
    const entry = allowCrossGridDrag ? getLayoutItem(workingLayout, id) : undefined;
    if(!entry || routeDrop(findCrossGridZoneAt, { x: clientX, y: clientY }, entry, effectiveLayoutId) !== 'accepted') {
      return false;
    }
    // The item now belongs to the other grid, so it leaves this one and the gesture is over.
    activeGesture = null;
    resetGestureState();
    applyLayoutChange(compactToLayout(removeLayoutItem(workingLayout, id), effectiveCols, compactType, compactor));
    return true;
  }

  // ---- Outside drop --------------------------------------------------------------------------------------------------------

  /** Where an item dragged in from outside would land; `null` when nothing is being dragged over the grid. */
  let outsidePreview = $state.raw<IOutsideDropBox | null>(null);

  /** Turns a drop into a layout item and hands it to the consumer; a drop without a usable payload is ignored. */
  function handleOutsideDrop(drop: IOutsideItemDropped): void {
    const item = buildOutsideDropItem(readOutsideDropPayload<unknown>(drop.dataTransfer, outsideDropMimeType), drop);
    if(item) {
      onItemDroppedFromOutside?.(item, drop);
    }
  }

  // While `allowOutsideDrop` is on, the grid listens for a native drag from outside. Every value the listeners need is read when an
  // event arrives, so a prop that changes later takes effect without re-attaching.
  $effect(() => {
    const root = rootElement;
    if(!allowOutsideDrop || !root) {
      return;
    }
    const controller = createOutsideDropController({
      settings: () => ({ colNum: effectiveCols, rowHeight, margin, containerWidth, maxRows, outsideDropWidth, outsideDropHeight, rtl: isMirrored }),
      accept: () => outsideDropAccept,
      rect: () => root.getBoundingClientRect(),
      onPreview: box => {
        outsidePreview = box;
      },
      onDrop: handleOutsideDrop,
    });
    controller.attach(root);
    return () => controller.detach();
  });

  const context: IGridContext = {
    get layout() { return workingLayout; },
    get colNum() { return effectiveCols; },
    get maxRows() { return maxRows; },
    get dragActivationDistance() { return dragActivationDistance; },
    get rowHeight() { return rowHeight; },
    get margin() { return margin; },
    get containerWidth() { return containerWidth; },
    get isDraggable() { return isDraggable; },
    get isResizable() { return isResizable; },
    get multiSelect() { return multiSelect; },
    get isBounded() { return isBounded; },
    get autoScroll() { return autoScroll; },
    get transformScale() { return transformScale; },
    get preserveAspectRatio() { return preserveAspectRatio; },
    get enableEditMode() { return enableEditMode; },
    get isMirrored() { return isMirrored; },
    get positionStrategy() { return strategy; },
    get showResizeHandles() { return showResizeHandles; },
    get resizeHandleColor() { return resizeHandleColor; },
    get resizeHandles() { return resizeHandles; },
    get borderRadiusPx() { return borderRadiusPx; },
    get useBorderRadius() { return useBorderRadius; },
    get ariaLabels() { return ariaLabels; },
    get activeGesture() { return activeGesture; },
    get maximizedItem() { return maximized; },
    get maximizedHeight() { return maximizedHeight; },
    get showMaximizeButton() { return showMaximizeButton; },
    get showCloseButton() { return showCloseButton; },
    beginGesture,
    endGesture,
    moveItem,
    resizeItem,
    registerItem,
    isSelected,
    itemClicked,
    toggleMaximize,
    dropItem,
  };
  setGridContext(context);

  /** The layout entry the dragged or resized item will land in, or the cell an item dragged in from outside would take; the placeholder is drawn at its cell. `undefined` when there is neither. */
  const placeholderItem = $derived.by((): ILayoutItem | undefined => {
    if(activeGesture) {
      return findLayoutItem(workingLayout, activeGesture.id);
    }
    return outsidePreview ? { i: OUTSIDE_DROP_PLACEHOLDER_ID, ...outsidePreview } : undefined;
  });
  /** The inline position style of the placeholder of `entry`, built the same way as an item's so the two line up exactly. */
  function placeholderStyleOf(entry: ILayoutItem): string {
    const rtl = isMirrored && entry.isMirrored !== false;
    const box = fitItemToGrid(entry, effectiveCols);
    return styleToString(strategy.getStyle({ ...calcItemPixelBox(box, context, rtl), rtl }));
  }
</script>

<!-- The root only listens to clicks and keys that bubble up from its items (a click on the bare background clears the selection;
     the keyboard shortcuts work from whichever item has focus). It is not a control itself. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  bind:this={rootElement}
  class={[buildRootClass(className, showGridLines), activeGesture !== null && 'kdl-grid-layout--active-drag', maximized !== null && 'kdl-grid-layout--maximized']}
  data-kdl-settling={settled ? undefined : ''}
  style={buildRootStyle(autoSize, containerHeight, transitionDurationMs, transitionTimingFunction, gridLineSizes, heightMode)}
  bind:clientWidth={measuredWidth}
  bind:clientHeight={measuredHeight}
  onclick={onRootClick}
  onkeydown={onRootKeydown}
>
  {@render children?.()}
  {#if placeholderItem}
    {#if placeholder}
      <div class="kdl-grid-placeholder-wrapper" style={placeholderStyleOf(placeholderItem)} aria-hidden="true" data-kdl-placeholder>{@render placeholder(placeholderItem)}</div>
    {:else}
      <div class="kdl-grid-placeholder" style={placeholderStyleOf(placeholderItem)} aria-hidden="true" data-kdl-placeholder></div>
    {/if}
  {/if}
  {#each guideState.set.alignment as guide (`${guide.axis}-${guide.position}`)}
    <div class="kdl-grid-alignment-guide" style={alignmentGuideStyle(guide, guideSettings)} aria-hidden="true" data-kdl-guide={guide.axis}></div>
  {/each}
  {#each spacingBadges as entry (entry.key)}
    <div class="kdl-grid-spacing-indicator" style={entry.badge.style} aria-hidden="true" data-kdl-spacing={entry.badge.axis}>{entry.badge.label}</div>
  {/each}
</div>
