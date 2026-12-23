<script lang="ts">
  /** Multi-select with group move, group resize, align and distribute. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 2, h: 2 },
    { i: 'b', x: 3, y: 1, w: 2, h: 2 },
    { i: 'c', x: 7, y: 0, w: 2, h: 2 },
  ]);
  let selectedItems: (string | number)[] = $state([]);
  let grid = $state.raw<ReturnType<typeof GridLayout>>();
</script>

<p>Click selects, Ctrl or Cmd adds, Shift selects a range. Selected items move and resize together.</p>
<div class="toolbar">
  <button type="button" onclick={() => grid?.alignSelected('left')}>Align left</button>
  <button type="button" onclick={() => grid?.distributeSelected('horizontal')}>Distribute horizontally</button>
  <button type="button" onclick={() => grid?.clearSelection()}>Clear selection</button>
</div>
<GridLayout bind:this={grid} bind:layout bind:selectedItems multiSelect rowHeight={60}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item, state)}<div class={['cell', state.isSelected && 'cell--selected']}>{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
<p>Selected: {selectedItems.join(', ') || 'none'}</p>
