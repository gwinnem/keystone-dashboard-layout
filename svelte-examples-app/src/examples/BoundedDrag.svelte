<script lang="ts">
  /** Bounded drag: with `isBounded` an item stops at the edges of the grid while it is dragged; without it it follows the pointer anywhere. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
    { i: 'c', x: 0, y: 2, w: 4, h: 2 },
  ]);
  let isBounded = $state(true);
</script>

<p>Drag an item past the edge of the grid: it stops there while bounded.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={isBounded} /> Bounded</label>
</div>
<div style="padding: 24px; border: 1px dashed #888;">
  <GridLayout bind:layout rowHeight={60} {isBounded}>
    {#each layout as entry (entry.i)}
      <GridItem i={entry.i}>
        {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
      </GridItem>
    {/each}
  </GridLayout>
</div>
