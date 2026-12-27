<script lang="ts">
  /** Grid dimensions: the number of columns, the row height and the margin between the items. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 2, h: 2 },
    { i: 'b', x: 2, y: 0, w: 2, h: 2 },
    { i: 'c', x: 4, y: 0, w: 2, h: 2 },
  ]);
  let colNum = $state(12);
  let rowHeight = $state(60);
  let gap = $state(10);
</script>

<p>Change the dimensions; the items keep their cells.</p>
<div class="toolbar">
  <label>Columns <input type="number" min="3" max="24" bind:value={colNum} /></label>
  <label>Row height <input type="number" min="20" max="200" bind:value={rowHeight} /></label>
  <label>Margin <input type="number" min="0" max="40" bind:value={gap} /></label>
</div>
<GridLayout bind:layout {colNum} {rowHeight} margin={[gap, gap]} showGridLines>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
