<script lang="ts">
  /** Cross-grid drop restrictions: the right-hand grid refuses drops (`disableExternalDrop`), and the source grid hears about it. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let left: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
  ]);
  let right: TLayout = $state([{ i: 'c', x: 0, y: 0, w: 4, h: 2 }]);
  let message = $state('Drag an item from the left grid into the right one.');
  let disableExternalDrop = $state(true);
</script>

<p>While "Right grid refuses drops" is on, a drop on it is rejected.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={disableExternalDrop} /> Right grid refuses drops</label>
  <span role="status">{message}</span>
</div>
<div class="two-grids">
  <GridLayout
    bind:layout={left}
    layoutId="left"
    rowHeight={60}
    allowCrossGridDrag
    onCrossGridDropRejected={({ itemId }) => (message = `Item ${itemId} was refused.`)}
  >
    {#each left as entry (entry.i)}
      <GridItem i={entry.i}>
        {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
      </GridItem>
    {/each}
  </GridLayout>
  <GridLayout
    bind:layout={right}
    layoutId="right"
    rowHeight={60}
    allowCrossGridDrag
    {disableExternalDrop}
    onCrossGridItemDropped={({ item }) => (message = `Item ${item.i} dropped on the right grid.`)}
  >
    {#each right as entry (entry.i)}
      <GridItem i={entry.i}>
        {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
      </GridItem>
    {/each}
  </GridLayout>
</div>
