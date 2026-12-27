<script lang="ts">
  /** Resize hint appearance: `showResizeHandles` and `resizeHandleColor` control how visible the resize handles are. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 3 },
    { i: 'b', x: 4, y: 0, w: 4, h: 3 },
  ]);
  let showResizeHandles = $state(true);
  let resizeHandleColor = $state('#2563eb');
</script>

<p>The handles sit on the edges and corners of each item.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={showResizeHandles} /> Show handles</label>
  <label>Colour <input type="color" bind:value={resizeHandleColor} /></label>
</div>
<GridLayout bind:layout rowHeight={60} {showResizeHandles} {resizeHandleColor}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
