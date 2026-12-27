<script lang="ts">
  /** Auto-size: with `autoSize` on the grid is as tall as its items; with it off the container's own CSS decides. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 6, h: 2 },
    { i: 'b', x: 6, y: 0, w: 6, h: 4 },
  ]);
  let autoSize = $state(true);
</script>

<p>Resize item b taller: the grid grows with it while auto-size is on.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={autoSize} /> Auto-size</label>
</div>
<div style="border: 1px dashed #888;">
  <GridLayout bind:layout rowHeight={60} {autoSize} showResizeHandles>
    {#each layout as entry (entry.i)}
      <GridItem i={entry.i}>
        {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
      </GridItem>
    {/each}
  </GridLayout>
</div>
