<script lang="ts">
  /** Visible grid lines behind the items (`showGridLines`), sized to the columns and rows in use, with the resize handles shown too. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
    { i: 'c', x: 8, y: 0, w: 4, h: 2 },
  ]);
  let showGridLines = $state(true);
  let showResizeHandles = $state(true);
</script>

<p>The lines mark every column and row, so a drag or a resize can be seen to land on them.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={showGridLines} /> Grid lines</label>
  <label><input type="checkbox" bind:checked={showResizeHandles} /> Resize handles</label>
</div>
<GridLayout bind:layout {showGridLines} {showResizeHandles} rowHeight={60}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
