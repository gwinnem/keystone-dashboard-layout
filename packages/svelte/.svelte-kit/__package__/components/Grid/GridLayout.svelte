<script lang="ts">
  /**
   * The grid container. Validates and compacts the bound `layout`, measures its own width, sizes itself to the layout, and
   * provides the context its `GridItem` children read. All the logic lives in the core package and in the plain `.ts` modules
   * next to this file; this component only wires it to Svelte's reactivity.
   */
  import { ECompactType, calcColWidth, getPositionStrategy } from 'keystone-dashboard-layout-core';
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { setGridContext } from './grid-context';
  import type { IActiveGesture, IGridContext } from './grid-context';
  import { dispatchItemMove, dispatchItemResize } from './grid-callbacks';
  import type { IGridItemRegistration } from './grid-item-props.interface';
  import type { IGridLayoutProps } from './grid-layout-props.interface';
  import {
    SEED_CONTAINER_WIDTH,
    applyMove,
    applyResize,
    assertValidLayout,
    buildRootClass,
    buildRootStyle,
    calcContainerHeight,
    calcItemPixelSize,
    compactToLayout,
    duplicateLayoutItem,
    forceCompact,
    layoutsEqual,
  } from './grid-layout-state';
  import type { IGridOperationSettings } from './grid-layout-state';

  let {
    layout = $bindable([]),
    colNum = 12,
    rowHeight = 150,
    margin = [10, 10],
    isDraggable = true,
    isResizable = true,
    preventCollision = false,
    enableEditMode = true,
    autoSize = true,
    useCssTransforms = true,
    positionStrategy = null,
    compactType = ECompactType.VERTICAL,
    compactor = null,
    resizeHandles = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'],
    showResizeHandles = false,
    resizeHandleColor = 'rgb(94 94 94 / 45%)',
    isMirrored = false,
    borderRadiusPx = 10,
    useBorderRadius = false,
    transitionDurationMs = 200,
    transitionTimingFunction = 'ease',
    ariaLabels,
    class: className,
    onLayoutUpdated,
    onItemMove,
    onItemMoved,
    onItemResize,
    onItemResized,
    children,
  }: IGridLayoutProps = $props();

  /** The measured width of the root element; `0` until it has been measured (and in environments without layout). */
  let measuredWidth = $state(0);
  const containerWidth = $derived(measuredWidth > 0 ? measuredWidth : SEED_CONTAINER_WIDTH);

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
  const workingLayout = $derived(compactToLayout(validLayout, colNum, compactType, compactor));
  const containerHeight = $derived(calcContainerHeight(workingLayout, rowHeight, margin));
  const strategy = $derived(positionStrategy ?? getPositionStrategy(useCssTransforms));

  // Writes the compacted layout back to the bound `layout` once it differs, then tells the consumer. The write makes the next
  // compaction a no-op, so this settles after one pass.
  $effect(() => {
    if(!layoutsEqual(layout, workingLayout)) {
      layout = workingLayout;
      onLayoutUpdated?.(workingLayout);
    }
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

  /** Tracks the gesture state for one move/resize call. */
  function trackGesture(id: string | number, kind: IActiveGesture['kind'], final: boolean): void {
    activeGesture = final ? null : { id, kind };
  }

  function operationSettings(): IGridOperationSettings {
    return { colNum, rowHeight, margin, containerWidth, preventCollision, compactType, compactor };
  }

  function moveItem(id: string | number, x: number, y: number, final = false): void {
    const registration = registrations.get(id)?.();
    const result = applyMove(workingLayout, id, x, y, operationSettings(), registration ?? {});
    if(!result) {
      return;
    }
    trackGesture(id, 'drag', final);
    layout = result.layout;
    dispatchItemMove({ id, x: result.item.x, y: result.item.y, final }, { onItemMove, onItemMoved }, registration?.callbacks);
    if(final) {
      onLayoutUpdated?.(result.layout);
    }
  }

  function resizeItem(id: string | number, w: number, h: number, final = false): void {
    const registration = registrations.get(id)?.();
    const result = applyResize(workingLayout, id, w, h, operationSettings(), registration ?? {});
    if(!result) {
      return;
    }
    trackGesture(id, 'resize', final);
    layout = result.layout;
    const colWidth = calcColWidth(containerWidth, margin[0], colNum);
    const [hPx, wPx] = calcItemPixelSize(result.item, { rowHeight, margin, colWidth });
    dispatchItemResize({ id, h: result.item.h, w: result.item.w, hPx, wPx, final }, { onItemResize, onItemResized }, registration?.callbacks);
    if(final) {
      onLayoutUpdated?.(result.layout);
    }
  }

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

  /**
   * Compacts the layout now, even when `compactType` is `none` (that only switches off the automatic compaction while dragging
   * and resizing). Updates the bound `layout`, calls `onLayoutUpdated` and returns the new layout. Before mount and after destroy
   * it changes nothing and returns the current layout.
   */
  export function compactNow(): TLayout {
    if(!alive) {
      return workingLayout;
    }
    const next = forceCompact(workingLayout, colNum, compactType, compactor);
    layout = next;
    onLayoutUpdated?.(next);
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
    const next = forceCompact(duplicate.layout, colNum, compactType, compactor);
    layout = next;
    onLayoutUpdated?.(next);
    return duplicate.id;
  }

  function registerItem(id: string | number, registration: () => IGridItemRegistration): () => void {
    registrations.set(id, registration);
    return () => {
      registrations.delete(id);
    };
  }

  const context: IGridContext = {
    get layout() { return workingLayout; },
    get colNum() { return colNum; },
    get rowHeight() { return rowHeight; },
    get margin() { return margin; },
    get containerWidth() { return containerWidth; },
    get isDraggable() { return isDraggable; },
    get isResizable() { return isResizable; },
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
    moveItem,
    resizeItem,
    registerItem,
  };
  setGridContext(context);
</script>

<div
  class={buildRootClass(className)}
  data-kdl-settling={settled ? undefined : ''}
  style={buildRootStyle(autoSize, containerHeight, transitionDurationMs, transitionTimingFunction)}
  bind:clientWidth={measuredWidth}
>
  {@render children?.()}
</div>
