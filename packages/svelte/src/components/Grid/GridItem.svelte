<script lang="ts">
  /**
   * One cell of the grid. Reads the layout entry with the matching `i` from the enclosing `GridLayout`, positions itself with the
   * core calculation helpers, and renders the `header` and body snippets. Must be rendered inside a `GridLayout`.
   *
   * It also owns the pointer interaction of its own element: the core native Pointer Events engine (`createNativeDraggable`,
   * `createNativeResizable`) is attached on mount and destroyed with the component. While a gesture runs the item follows the
   * pointer freely (`liveRect`), and every change of grid cell is reported to the grid, which moves the other items and shows
   * the placeholder.
   */
  import { createNativeAutoScroll, createNativeDraggable, createNativeResizable } from 'keystone-dashboard-layout-core';
  import type { INativeDragEvent, INativeResizeEvent, TResizeHandle } from 'keystone-dashboard-layout-core';
  import { onDestroy, untrack } from 'svelte';
  import { useGridContext } from './grid-context';
  import {
    boundRect,
    boxToAnchoredRect,
    dragRect,
    edgesOfHandle,
    keepAspectRatio,
    movesHorizontalAnchor,
    pixelsToGridPosition,
    pixelsToGridSize,
    resizeRect,
    rowsForContentHeight,
  } from './grid-interaction';
  import type { IAnchoredRect, IGridPosition, IGridSize, IGridUnitSettings } from './grid-interaction';
  import { resolveKeyboardStep, resolveSelectionKey } from './grid-keyboard';
  import { findLayoutItem, instructionsId, resolveItemState, unknownItemMessage } from './grid-item-position';
  import type { IItemGridBox } from './grid-item-position';
  import type { IGridItemProps, IGridItemSnippetState } from './grid-item-props.interface';

  let {
    i,
    isDraggable,
    isResizable,
    isBounded,
    autoScroll,
    preserveAspectRatio,
    isStatic,
    minW,
    maxW,
    minH,
    maxH,
    resizeHandles,
    selected = false,
    showMaximizeButton,
    showCloseButton,
    dragAllowFrom = null,
    dragIgnoreFrom = 'a, button',
    dragActivationDistance = null,
    resizeIgnoreFrom = null,
    autoHeight = false,
    header,
    children,
    class: className,
    onMove,
    onMoved,
    onResize,
    onResized,
    onRemoveItem,
  }: IGridItemProps = $props();

  const grid = useGridContext();

  /** The item's root element; `null` until it is rendered, and again while the item has no layout entry. */
  let element = $state<HTMLElement | null>(null);
  /** The element wrapping the content when `autoHeight` is on; the one whose size is observed. */
  let autoHeightWrapper = $state<HTMLElement | null>(null);
  /** Where the item is drawn while a drag or resize is in progress; `null` otherwise, when the layout decides. */
  let liveRect = $state<IAnchoredRect | null>(null);

  const item = $derived(findLayoutItem(grid.layout, i));
  const gesture = $derived(grid.activeGesture);
  const isDragging = $derived(gesture?.id === i && gesture.kind === 'drag');
  const isResizing = $derived(gesture?.id === i && gesture.kind === 'resize');
  /** Marked by the `selected` prop, or by being in the grid's selection. */
  const isSelected = $derived(selected || grid.isSelected(i));
  /** Which item the grid has maximized, if any: this one fills the grid and every other one is hidden. */
  const maximizedId = $derived(grid.maximizedItem);
  const isMaximized = $derived(maximizedId === i);
  /** Whether this item shows the maximize button: its own prop wins over the grid-wide one. */
  const hasMaximizeButton = $derived(showMaximizeButton ?? grid.showMaximizeButton);
  /**
   * Whether this item shows the close button: its own prop wins over the grid-wide one, and the button only exists while edit mode is
   * on for the item (its layout entry wins over the grid) and the item is not static, as in the Vue package.
   */
  const hasCloseButton = $derived((showCloseButton ?? grid.showCloseButton) && (item?.enableEditMode ?? grid.enableEditMode) && !(isStatic ?? item?.isStatic ?? false));
  // Not called `state`: a variable of that name makes the compiler read every `$state` rune as a store subscription to it.
  const view = $derived(
    item
      ? resolveItemState(
          item,
          {
            isDraggable,
            isResizable,
            isStatic,
            resizeHandles,
            hasHeader: header !== undefined,
            extraClass: className,
            isDragging,
            isResizing,
            isSelected,
            liveRect: liveRect ?? undefined,
            maximize: maximizedId === null ? undefined : { isMaximized, isHidden: !isMaximized, containerHeight: grid.maximizedHeight },
          },
          grid,
        )
      : undefined,
  );
  /** What the snippets are told about the item's current state; `current` is the resolved state of an item that has a layout entry. */
  function snippetStateOf(current: NonNullable<typeof view>): IGridItemSnippetState {
    return {
      isStatic: current.isStatic,
      isDraggable: current.isDraggable,
      isResizable: current.isResizable,
      isDragging,
      isResizing,
      isSelected,
      isMaximized,
    };
  }
  /**
   * The resize handles this item renders, joined into one string. A string compares by value, so the effect that attaches the
   * resize engine depends on this and not on `view`, which changes on every pointer move; otherwise the engine would be torn
   * down in the middle of the gesture it is running.
   */
  const handleKey = $derived(view?.isResizable ? view.resizeHandles.join(',') : '');

  // Lets the grid call this item's own callbacks. The getter form means a callback that changes later is still the one called.
  // The id is read once, untracked: an item is registered under the id it was created with, so a consumer must key its items by
  // id (`{#each layout as entry (entry.i)}`), which makes a different id a different item.
  const unregister = grid.registerItem(untrack(() => i), () => ({ callbacks: { onMove, onMoved, onResize, onResized }, isStatic, minW, maxW, minH, maxH }));

  /** What the pixel to grid-unit conversions read, taken fresh each time so a changed container width or column count is used. */
  function unitSettings(): IGridUnitSettings {
    return { colNum: grid.colNum, rowHeight: grid.rowHeight, margin: grid.margin, containerWidth: grid.containerWidth, maxRows: grid.maxRows };
  }

  /** Scrolls the nearest scrollable ancestor during a drag or resize near its edge; started and stopped with each gesture. */
  const scroller = createNativeAutoScroll();

  /** The grid's `transformScale`; a value that is not a positive number leaves the pointer distances as they are. */
  function pointerScale(): number {
    const scale = grid.transformScale;
    return scale > 0 && Number.isFinite(scale) ? scale : 1;
  }

  /** Whether this item auto-scrolls: its own prop wins over the grid's. */
  function autoScrolls(): boolean {
    return autoScroll ?? grid.autoScroll;
  }

  /** The state of a gesture in progress, kept in plain variables: nothing renders from it, `liveRect` is what the template reads. */
  interface IGestureOrigin {
    /** The item's rectangle when the gesture began. */
    rect: IAnchoredRect;
    /** Its grid box when the gesture began. */
    box: IItemGridBox;
    /** The pointer position when the gesture began. */
    clientX: number;
    clientY: number;
    /** The last position and size reported to the grid. */
    last: IGridPosition & IGridSize;
    /** Whether the grid has been told about at least one change. */
    committed: boolean;
  }
  let dragOrigin: IGestureOrigin | null = null;
  let resizeOrigin: (IGestureOrigin & { edges: ReturnType<typeof edgesOfHandle> }) | null = null;

  /** Whether another item has a gesture running; a second pointer on this item must not start a competing one. */
  function otherGestureActive(): boolean {
    return grid.activeGesture !== null && grid.activeGesture.id !== i;
  }

  /** Whether the click that follows the end of a drag or resize must be ignored; it is not a selection click. */
  let suppressClick = false;

  /** Ignores the click the browser sends right after a drag or resize ends on this item. */
  function armClickSuppression(): void {
    suppressClick = true;
    setTimeout(() => {
      suppressClick = false;
    }, 0);
  }

  /** Reports a click to the grid, which selects with it when `multiSelect` is on. */
  function handleClick(event: MouseEvent): void {
    if(suppressClick) {
      suppressClick = false;
      return;
    }
    grid.itemClicked(i, { ctrlKey: event.ctrlKey, metaKey: event.metaKey, shiftKey: event.shiftKey });
  }

  /**
   * Moves or resizes the item by one cell for an arrow key, as one complete gesture: the same path a pointer drag takes, so
   * collisions, compaction, the group (`multiSelect`), undo and the callbacks behave identically. Focus stays on this element,
   * which the grid keeps in the DOM (it is keyed by id). Space and Enter select the item like a click does (with `multiSelect` on).
   */
  function handleKeydown(event: KeyboardEvent): void {
    if(!view || !item || otherGestureActive()) {
      return;
    }
    const selecting = resolveSelectionKey(event, grid.multiSelect, element);
    if(selecting) {
      // Space would scroll the page, and Enter does nothing useful on a group; both mean "select" here.
      event.preventDefault();
      grid.itemClicked(i, selecting);
      return;
    }
    const outcome = resolveKeyboardStep(
      event,
      { ...view.box, minW: minW ?? item.minW, maxW: maxW ?? item.maxW, minH: minH ?? item.minH, maxH: maxH ?? item.maxH },
      { colNum: grid.colNum, maxRows: grid.maxRows, rtl: view.rtl, isDraggable: view.isDraggable, isResizable: view.isResizable },
    );
    if(!outcome.handled) {
      return;
    }
    event.preventDefault();
    const step = outcome.step;
    if(step === null) {
      return;
    }
    if(step.kind === 'move') {
      grid.beginGesture(i, 'drag');
      grid.moveItem(i, step.x, step.y, true);
    } else {
      grid.beginGesture(i, 'resize');
      grid.resizeItem(i, step.w, step.h, true);
    }
    // A step the grid turned down (nothing to change after collisions) never reaches its final call; end the gesture anyway.
    grid.endGesture(i);
  }

  /**
   * Presses the maximize button: maximizes the item, or restores it. The click is not a selection click. The button takes the focus
   * itself, because Safari does not focus a button on click, and without the focus in the grid the Escape key that restores a
   * maximized item would never reach it.
   */
  function handleMaximizeClick(event: MouseEvent): void {
    event.stopPropagation();
    (event.currentTarget as HTMLElement).focus();
    grid.toggleMaximize(i);
  }

  /**
   * Presses the close button: reports the item's id to `onRemoveItem`. The grid never removes the item itself; the consumer decides.
   * The click is not a selection click.
   */
  function handleCloseClick(event: MouseEvent): void {
    event.stopPropagation();
    onRemoveItem?.(i);
  }

  /** Handles the three drag events of the core engine. */
  function handleDrag(event: INativeDragEvent): void {
    if(!view || !view.isDraggable || otherGestureActive()) {
      return;
    }
    if(event.type === 'dragstart') {
      const box = view.box;
      dragOrigin = { rect: boxToAnchoredRect(box, grid, view.rtl), box, clientX: event.clientX, clientY: event.clientY, last: { x: box.x, y: box.y, w: box.w, h: box.h }, committed: false };
      grid.beginGesture(i, 'drag');
      liveRect = dragOrigin.rect;
      if(autoScrolls() && element) {
        scroller.start(element);
      }
      return;
    }
    if(!dragOrigin) {
      return;
    }
    const origin = dragOrigin;
    const scale = pointerScale();
    const free = dragRect(origin.rect, (event.clientX - origin.clientX) / scale, (event.clientY - origin.clientY) / scale, view.rtl);
    // `isBounded`: the item's own prop wins over the grid's; a bounded item stops at the grid's edges.
    const rect = (isBounded ?? grid.isBounded) ? boundRect(free, grid.containerWidth, grid.maximizedHeight) : free;
    const position = pixelsToGridPosition(rect.horizontal, rect.top, origin.box, unitSettings());
    const changed = position.x !== origin.last.x || position.y !== origin.last.y;
    if(event.type === 'dragmove') {
      liveRect = rect;
      if(autoScrolls()) {
        scroller.update(event.clientX, event.clientY);
      }
      if(changed) {
        origin.last = { ...origin.last, ...position };
        origin.committed = true;
        grid.moveItem(i, position.x, position.y, false);
      }
      return;
    }
    // dragend: commit the final cell. A drag that ended on the cell it started from, without ever leaving it, is not a move.
    scroller.stop();
    dragOrigin = null;
    liveRect = null;
    // A drop on another grid hands the item over; the grid it leaves has nothing left to commit.
    if(grid.dropItem(i, event.clientX, event.clientY)) {
      armClickSuppression();
      return;
    }
    if(changed || origin.committed) {
      armClickSuppression();
      grid.moveItem(i, position.x, position.y, true);
    } else {
      grid.endGesture(i);
    }
  }

  /** Handles the three resize events of the core engine. */
  function handleResize(event: INativeResizeEvent): void {
    if(!view || !view.isResizable || otherGestureActive()) {
      return;
    }
    if(event.type === 'resizestart') {
      const box = view.box;
      resizeOrigin = {
        rect: boxToAnchoredRect(box, grid, view.rtl),
        box,
        clientX: event.clientX,
        clientY: event.clientY,
        last: { x: box.x, y: box.y, w: box.w, h: box.h },
        committed: false,
        edges: event.edges,
      };
      grid.beginGesture(i, 'resize');
      liveRect = resizeOrigin.rect;
      if(autoScrolls() && element) {
        scroller.start(element);
      }
      return;
    }
    if(!resizeOrigin) {
      return;
    }
    const origin = resizeOrigin;
    const scale = pointerScale();
    const free = resizeRect(origin.rect, origin.edges, (event.clientX - origin.clientX) / scale, (event.clientY - origin.clientY) / scale, view.rtl);
    // `preserveAspectRatio`: the item's own prop wins over the grid's; the ratio is the one the item had when the resize began.
    const rect = (preserveAspectRatio ?? grid.preserveAspectRatio) ? keepAspectRatio(free, origin.rect, origin.edges) : free;
    const size = pixelsToGridSize(rect.width, rect.height, unitSettings());
    // Only the left/top edge moves the item; the other edges keep its cell.
    const target = pixelsToGridPosition(rect.horizontal, rect.top, size, unitSettings());
    const x = movesHorizontalAnchor(origin.edges, view.rtl) ? target.x : origin.box.x;
    const y = origin.edges.top ? target.y : origin.box.y;
    const changed = size.w !== origin.last.w || size.h !== origin.last.h || x !== origin.last.x || y !== origin.last.y;
    if(event.type === 'resizemove') {
      liveRect = rect;
      if(autoScrolls()) {
        scroller.update(event.clientX, event.clientY);
      }
      if(changed) {
        origin.last = { x, y, ...size };
        origin.committed = true;
        grid.resizeItem(i, size.w, size.h, false, { x, y });
      }
      return;
    }
    scroller.stop();
    resizeOrigin = null;
    liveRect = null;
    if(changed || origin.committed) {
      armClickSuppression();
      grid.resizeItem(i, size.w, size.h, true, { x, y });
    } else {
      grid.endGesture(i);
    }
  }

  // Attach the drag engine once the element exists. The engine reads its options on every pointerdown, so a changed prop needs
  // no re-attach; only the element itself is tracked here.
  $effect(() => {
    const root = element;
    if(!root) {
      return;
    }
    const engine = createNativeDraggable(
      root,
      () => ({
        enabled: view !== undefined && view.isDraggable,
        allowFrom: dragAllowFrom,
        ignoreFrom: dragIgnoreFrom,
        activationDistance: dragActivationDistance ?? grid.dragActivationDistance ?? null,
      }),
      handleDrag,
    );
    return () => engine.destroy();
  });

  // Attach the resize engine to the handle elements, which exist by the time an effect runs. Re-attached only when the set of
  // handles changes (see `handleKey`).
  $effect(() => {
    const root = element;
    const keys = handleKey;
    if(!root || keys === '') {
      return;
    }
    const handles: Partial<Record<TResizeHandle, HTMLElement>> = {};
    // Every handle the item renders carries its name; `keys` only decides when this effect runs again.
    for(const node of root.querySelectorAll<HTMLElement>(':scope > [data-kdl-resize-handle]')) {
      handles[node.dataset.kdlResizeHandle as TResizeHandle] = node;
    }
    const engine = createNativeResizable(root, handles, () => ({ enabled: view !== undefined && view.isResizable, ignoreFrom: resizeIgnoreFrom }), handleResize);
    return () => engine.destroy();
  });

  /** Sets `h` to the rows the observed content needs. Only the height follows the content; the width is the user's to set. */
  function applyAutoHeight(node: HTMLElement): void {
    if(!item || view?.isStatic) {
      return;
    }
    const rows = rowsForContentHeight(node.getBoundingClientRect().height, grid.rowHeight, grid.margin[1]);
    if(rows !== item.h) {
      grid.resizeItem(i, item.w, rows, true);
    }
  }

  // Watch the content wrapper when `autoHeight` is on. Both a growing and a shrinking content size reach `applyAutoHeight`, and
  // the observer is disconnected when `autoHeight` turns off or the item is destroyed.
  $effect(() => {
    const node = autoHeightWrapper;
    if(!autoHeight || !node || typeof ResizeObserver === 'undefined') {
      return;
    }
    const observer = new ResizeObserver(() => applyAutoHeight(node));
    observer.observe(node);
    return () => observer.disconnect();
  });

  // The item can be destroyed in the middle of a gesture; end it so the grid is not left showing a placeholder for it.
  onDestroy(() => {
    scroller.stop();
    unregister();
    if(dragOrigin || resizeOrigin) {
      grid.endGesture(untrack(() => i));
    }
  });

  // An id with no layout entry renders nothing; say so once per id rather than failing silently.
  $effect(() => {
    if(item === undefined) {
      console.warn(unknownItemMessage(i));
    }
  });
</script>

{#snippet content(current: NonNullable<typeof item>, snippetState: IGridItemSnippetState)}
  {#if autoHeight}
    <div class="kdl-grid-item-auto-height-wrapper" bind:this={autoHeightWrapper}>{@render children?.(current, snippetState)}</div>
  {:else}
    {@render children?.(current, snippetState)}
  {/if}
{/snippet}

{#if item && view}
  <!-- The item is focusable and operable by the arrow keys when it can be moved or resized; a click selects it. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div
    bind:this={element}
    onclick={handleClick}
    onkeydown={handleKeydown}
    role={view.roleDescription === undefined ? undefined : 'group'}
    tabindex={view.isDraggable || view.isResizable ? 0 : undefined}
    class={view.classes}
    style={view.style}
    data-grid-item-id={i}
    aria-roledescription={view.roleDescription}
    aria-describedby={view.instructions === '' ? undefined : instructionsId(i)}
  >
    {#if view.instructions !== ''}
      <span id={instructionsId(i)} class="kdl-visually-hidden">{view.instructions}</span>
    {/if}
    {#if header}
      <div class="kdl-grid-item-header">{@render header(item, snippetStateOf(view))}</div>
      <div class="kdl-grid-item-body">{@render content(item, snippetStateOf(view))}</div>
    {:else}
      {@render content(item, snippetStateOf(view))}
    {/if}
    {#if hasCloseButton}
      <button type="button" class="kdl-btn-close" data-kdl-close-button onclick={handleCloseClick}>
        <span class="kdl-visually-hidden">{view.ariaLabels.closeButton}</span>
      </button>
    {/if}
    {#if hasMaximizeButton}
      <button type="button" class="kdl-btn-maximize" data-kdl-maximize-button onclick={handleMaximizeClick}>
        <span class="kdl-visually-hidden">{isMaximized ? view.ariaLabels.restoreButton : view.ariaLabels.maximizeButton}</span>
      </button>
    {/if}
    {#if view.isResizable}
      {#each view.resizeHandles as handle (handle)}
        <span class="kdl-resize-hint kdl-resize-hint--{handle}" data-kdl-resize-handle={handle}></span>
      {/each}
    {/if}
  </div>
{/if}
