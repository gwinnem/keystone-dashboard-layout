<script lang="ts">
  /**
   * One cell of the grid. Reads the layout entry with the matching `i` from the enclosing `GridLayout`, positions itself with the
   * core calculation helpers, and renders the `header` and body snippets. Must be rendered inside a `GridLayout`.
   */
  import { onDestroy, untrack } from 'svelte';
  import { useGridContext } from './grid-context';
  import { findLayoutItem, instructionsId, resolveItemState, unknownItemMessage } from './grid-item-position';
  import type { IGridItemProps, IGridItemSnippetState } from './grid-item-props.interface';

  let {
    i,
    isDraggable,
    isResizable,
    isStatic,
    minW,
    maxW,
    minH,
    maxH,
    resizeHandles,
    selected = false,
    header,
    children,
    class: className,
    onMove,
    onMoved,
    onResize,
    onResized,
  }: IGridItemProps = $props();

  const grid = useGridContext();

  const item = $derived(findLayoutItem(grid.layout, i));
  const gesture = $derived(grid.activeGesture);
  const isDragging = $derived(gesture?.id === i && gesture.kind === 'drag');
  const isResizing = $derived(gesture?.id === i && gesture.kind === 'resize');
  const state = $derived(
    item
      ? resolveItemState(
          item,
          { isDraggable, isResizable, isStatic, resizeHandles, hasHeader: header !== undefined, extraClass: className, isDragging, isResizing, isSelected: selected },
          grid,
        )
      : undefined,
  );
  /** What the snippets are told about the item's current state. */
  const snippetState = $derived<IGridItemSnippetState>({
    isStatic: state?.isStatic ?? false,
    isDraggable: state?.isDraggable ?? false,
    isResizable: state?.isResizable ?? false,
    isDragging,
    isResizing,
    isSelected: selected,
  });

  // Lets the grid call this item's own callbacks. The getter form means a callback that changes later is still the one called.
  // The id is read once, untracked: an item is registered under the id it was created with, so a consumer must key its items by
  // id (`{#each layout as entry (entry.i)}`), which makes a different id a different item.
  const unregister = grid.registerItem(untrack(() => i), () => ({ callbacks: { onMove, onMoved, onResize, onResized }, isStatic, minW, maxW, minH, maxH }));
  onDestroy(unregister);

  // An id with no layout entry renders nothing; say so once per id rather than failing silently.
  $effect(() => {
    if(item === undefined) {
      console.warn(unknownItemMessage(i));
    }
  });
</script>

{#if item && state}
  <div
    class={state.classes}
    style={state.style}
    data-grid-item-id={i}
    aria-roledescription={state.roleDescription}
    aria-describedby={state.instructions === '' ? undefined : instructionsId(i)}
  >
    {#if state.instructions !== ''}
      <span id={instructionsId(i)} class="kdl-visually-hidden">{state.instructions}</span>
    {/if}
    {#if header}
      <div class="kdl-grid-item-header">{@render header(item, snippetState)}</div>
      <div class="kdl-grid-item-body">{@render children?.(item, snippetState)}</div>
    {:else}
      {@render children?.(item, snippetState)}
    {/if}
  </div>
{/if}
