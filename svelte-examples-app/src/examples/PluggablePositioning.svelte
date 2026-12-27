<script lang="ts">
  /** Pluggable positioning: `positionStrategy` decides how an item is placed, with CSS transforms or with `top` and `left`. */
  import { getPositionStrategy } from 'keystone-dashboard-layout-core';
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
  ]);
  let transforms = $state(true);
  const strategy = $derived(getPositionStrategy(transforms));
</script>

<p>Inspect an item: it is placed with {transforms ? 'transform' : 'top and left'}.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={transforms} /> Use CSS transforms</label>
</div>
<GridLayout bind:layout rowHeight={60} positionStrategy={strategy}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
