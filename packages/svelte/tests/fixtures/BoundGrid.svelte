<script lang="ts">
  /** Test harness: owns the layout as state, binds it to a grid, and reports every value the grid writes back. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from '../../src/index';

  let { initial, onChange }: { initial: TLayout; onChange: (layout: TLayout) => void } = $props();

  // svelte-ignore state_referenced_locally
  let layout = $state(initial);

  $effect(() => {
    onChange($state.snapshot(layout) as TLayout);
  });
</script>

<GridLayout bind:layout>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i} />
  {/each}
</GridLayout>
