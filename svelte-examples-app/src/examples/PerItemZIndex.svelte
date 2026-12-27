<script lang="ts">
  /** Per-item z-index: the `zIndex` of a layout entry decides which of two overlapping items is on top. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { ECompactType } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'low', x: 0, y: 0, w: 6, h: 3, zIndex: 1 },
    { i: 'high', x: 3, y: 1, w: 6, h: 3, zIndex: 5 },
  ]);
</script>

<p>The two items overlap (collisions are allowed here); "high" has the larger z-index and stays on top.</p>
<GridLayout bind:layout rowHeight={60} compactType={ECompactType.NONE} preventCollision={false}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i} (z {entry.zIndex})</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
