<script lang="ts">
  /**
   * Test harness: a grid whose items are given no `children` and no `header` snippet, only the props in `itemProps`. Lives in
   * `tests/` so it is never published.
   */
  import { GridItem, GridLayout } from '../../src/index';
  import type { IGridItemProps, IGridLayoutProps } from '../../src/index';

  interface IBareItemGridProps extends IGridLayoutProps {
    itemProps?: Partial<IGridItemProps>;
  }

  let { layout = $bindable([]), itemProps = {}, ...rest }: IBareItemGridProps = $props();
</script>

<GridLayout bind:layout {...rest}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i} {...itemProps} />
  {/each}
</GridLayout>
