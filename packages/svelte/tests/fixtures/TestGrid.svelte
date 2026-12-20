<script lang="ts">
  /**
   * Test harness: a grid with one `GridItem` per layout entry, an optional header, and an optional probe that receives the grid
   * context. Lives in `tests/` so it is never published.
   */
  import { GridItem, GridLayout } from '../../src/index';
  import type { IGridContext, IGridItemProps, IGridLayoutProps } from '../../src/index';
  import ContextProbe from './ContextProbe.svelte';

  interface ITestGridProps extends IGridLayoutProps {
    probe?: (context: IGridContext) => void;
    itemProps?: Partial<IGridItemProps>;
    withHeader?: boolean;
  }

  let { layout = $bindable([]), probe, itemProps = {}, withHeader = false, ...rest }: ITestGridProps = $props();
</script>

<GridLayout bind:layout {...rest}>
  {#each layout as entry (entry.i)}
    {#if withHeader}
      <GridItem i={entry.i} {...itemProps}>
        {#snippet header(l)}
          <b data-testid={`header-${l.i}`}>header {l.i}</b>
        {/snippet}
        {#snippet children(l, s)}
          <span data-testid={`content-${l.i}`} data-dragging={s.isDragging} data-selected={s.isSelected}>content {l.i}</span>
        {/snippet}
      </GridItem>
    {:else}
      <GridItem i={entry.i} {...itemProps}>
        {#snippet children(l, s)}
          <span data-testid={`content-${l.i}`} data-dragging={s.isDragging} data-selected={s.isSelected}>content {l.i}</span>
        {/snippet}
      </GridItem>
    {/if}
  {/each}
  {#if probe}<ContextProbe {probe} />{/if}
</GridLayout>
