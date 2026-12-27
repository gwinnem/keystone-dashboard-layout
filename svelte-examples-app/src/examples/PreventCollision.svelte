<script lang="ts">
  /** Prevent collision: with `preventCollision` an item cannot be moved onto another one, so nothing is ever pushed away. */
  import { ECompactType } from 'keystone-dashboard-layout-core';
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
    { i: 'c', x: 8, y: 0, w: 4, h: 2 },
  ]);
  let preventCollision = $state(true);
</script>

<p>Try to drop an item onto another: it is refused while collisions are prevented, and pushes the other item away otherwise.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={preventCollision} /> Prevent collision</label>
</div>
<GridLayout bind:layout rowHeight={60} {preventCollision} compactType={ECompactType.NONE}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
