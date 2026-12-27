<script lang="ts">
  /** Restricted resize handles: a layout entry can limit its own `resizeHandles`, here to the bottom-right corner and the right edge. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'all handles', x: 0, y: 0, w: 4, h: 3 },
    { i: 'corner and right', x: 4, y: 0, w: 4, h: 3, resizeHandles: ['se', 'e'] },
    { i: 'bottom only', x: 8, y: 0, w: 4, h: 3, resizeHandles: ['s'] },
  ]);
</script>

<p>Each item offers only the handles listed on its entry.</p>
<GridLayout bind:layout rowHeight={60} showResizeHandles>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
