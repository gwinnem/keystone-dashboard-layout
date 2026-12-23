<script lang="ts">
  /**
   * Test harness: a grid whose items carry a `CloseButton` in their content, so the button can read the grid's `ariaLabels`
   * from context. Lives in `tests/` so it is never published.
   */
  import { CloseButton, GridItem, GridLayout } from '../../src/index';
  import type { IGridLayoutProps } from '../../src/index';

  let { layout = $bindable([]), ...rest }: IGridLayoutProps = $props();
</script>

<GridLayout bind:layout {...rest}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(l)}
        <CloseButton i={l.i} />
      {/snippet}
    </GridItem>
  {/each}
</GridLayout>
