<script lang="ts">
  /** Drag activation distance: a press must travel this many pixels before a drag starts, so a click never moves an item. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
  ]);
  let distance = $state(20);
</script>

<p>Drag an item less than the distance: it stays put.</p>
<div class="toolbar">
  <label>Distance <input type="range" min="0" max="100" bind:value={distance} /> {distance}px</label>
</div>
<GridLayout bind:layout rowHeight={60} dragActivationDistance={distance}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
