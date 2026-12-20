<script lang="ts">
  /**
   * Test harness for the imperative methods: owns the layout as state, binds it to a grid, hands the bound component instance to
   * the test through `onReady`, and reports every layout the grid writes back.
   */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from '../../src/index';
  import type { IGridLayoutApi, IGridLayoutProps } from '../../src/index';

  interface IMethodGridProps extends Omit<IGridLayoutProps, 'layout'> {
    initial: TLayout;
    onChange?: (layout: TLayout) => void;
    onReady?: (grid: IGridLayoutApi) => void;
  }

  let { initial, onChange, onReady, ...rest }: IMethodGridProps = $props();

  // svelte-ignore state_referenced_locally
  let layout = $state(initial);
  let grid = $state.raw<ReturnType<typeof GridLayout>>();

  $effect(() => {
    onChange?.($state.snapshot(layout) as TLayout);
  });

  $effect(() => {
    if(grid) {
      onReady?.(grid);
    }
  });
</script>

<GridLayout bind:this={grid} bind:layout {...rest}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i} />
  {/each}
</GridLayout>
