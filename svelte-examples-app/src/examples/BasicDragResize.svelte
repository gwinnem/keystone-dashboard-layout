<script lang="ts">
  /** Basic drag and resize: the smallest useful grid. Arrow keys move the focused item, Shift and an arrow resize it. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
    { i: 'c', x: 8, y: 0, w: 4, h: 2, isStatic: true },
  ]);
</script>

<p>Drag and resize the items, or focus one and use the arrow keys (Shift and an arrow resizes). Item c is static.</p>
<GridLayout bind:layout rowHeight={60}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
