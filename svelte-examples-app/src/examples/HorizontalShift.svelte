<script lang="ts">
  /** Horizontal shift: with `horizontalShift` an item that is dragged across another pushes it sideways instead of down. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 3, h: 2 },
    { i: 'b', x: 3, y: 0, w: 3, h: 2 },
    { i: 'c', x: 6, y: 0, w: 3, h: 2 },
  ]);
  let horizontalShift = $state(true);
</script>

<p>Drag item a across item b and compare the two settings.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={horizontalShift} /> Horizontal shift</label>
</div>
<GridLayout bind:layout rowHeight={60} {horizontalShift}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
