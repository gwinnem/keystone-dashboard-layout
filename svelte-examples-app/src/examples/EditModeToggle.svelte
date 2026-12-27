<script lang="ts">
  /** Edit mode: `enableEditMode` is the master switch; off, nothing can be dragged or resized and the buttons are gone. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
    { i: 'c', x: 8, y: 0, w: 4, h: 2 },
  ]);
  let enableEditMode = $state(true);
</script>

<p>Switch edit mode off to turn the grid into a read-only view.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={enableEditMode} /> Edit mode</label>
</div>
<GridLayout bind:layout rowHeight={60} {enableEditMode} showCloseButton showResizeHandles>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
