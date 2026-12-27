<script lang="ts">
  /** Snap: with `snapToGrid` a dragged item snaps to the edges of the other items when it comes within `snapThreshold` cells. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { ECompactType } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 3, h: 2 },
    { i: 'b', x: 6, y: 1, w: 3, h: 2 },
    { i: 'c', x: 2, y: 4, w: 3, h: 2 },
  ]);
  let snapToGrid = $state(true);
  let snapThreshold = $state(1);
</script>

<p>Drag an item near another: it snaps to its edge.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={snapToGrid} /> Snap</label>
  <label>Threshold <input type="number" min="1" max="4" bind:value={snapThreshold} /> cells</label>
</div>
<GridLayout bind:layout rowHeight={50} {snapToGrid} {snapThreshold} compactType={ECompactType.NONE} showAlignmentGuides>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
