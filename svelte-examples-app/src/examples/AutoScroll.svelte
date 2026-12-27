<script lang="ts">
  /** Auto-scroll: dragging an item near the edge of a scrollable container scrolls it (`autoScroll`). */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state(Array.from({ length: 12 }, (_, index) => ({ i: String(index + 1), x: (index % 3) * 4, y: Math.floor(index / 3) * 2, w: 4, h: 2 })));
  let autoScroll = $state(true);
</script>

<p>Drag an item toward the bottom or top edge of the box: with auto-scroll on, the box scrolls along.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={autoScroll} /> Auto-scroll</label>
</div>
<div class="scroll-box" style="height: 280px; overflow: auto;" tabindex="-1">
  <GridLayout bind:layout rowHeight={60} {autoScroll}>
    {#each layout as entry (entry.i)}
      <GridItem i={entry.i}>
        {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
      </GridItem>
    {/each}
  </GridLayout>
</div>
