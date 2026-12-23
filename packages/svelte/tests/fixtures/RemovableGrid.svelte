<script lang="ts">
  /**
   * Test harness: owns the layout as state, binds it to a grid, and offers a button that removes item `b`, the way a consumer
   * removes an item (by changing its own state, not by re-rendering the grid with new props).
   */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from '../../src/index';
  import type { IGridLayoutProps } from '../../src/index';

  interface IRemovableGridProps extends Omit<IGridLayoutProps, 'layout'> {
    initial: TLayout;
  }

  let { initial, ...rest }: IRemovableGridProps = $props();

  // svelte-ignore state_referenced_locally
  let layout = $state(initial);
</script>

<button type="button" data-testid="remove-b" onclick={() => (layout = layout.filter(entry => entry.i !== 'b'))}>remove b</button>

<GridLayout bind:layout {...rest}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i} />
  {/each}
</GridLayout>
