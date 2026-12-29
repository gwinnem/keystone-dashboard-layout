<script lang="ts">
  /**
   * Test harness: a grid with a custom `placeholder` snippet, which draws the target cell of a drag or resize in place of the
   * default placeholder. Lives in `tests/` so it is never published.
   */
  import { GridItem, GridLayout } from '../../src/index';
  import type { IGridLayoutProps } from '../../src/index';

  let { layout = $bindable([]), ...rest }: IGridLayoutProps = $props();
</script>

<GridLayout bind:layout {...rest}>
  {#snippet placeholder(target)}
    <i data-testid="custom-placeholder" data-target={target.i}>drop {target.i}</i>
  {/snippet}
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i} />
  {/each}
</GridLayout>
