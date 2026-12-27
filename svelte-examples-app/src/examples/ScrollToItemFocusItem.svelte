<script lang="ts">
  /** `scrollToItem` and `focusItem`: bring an item that may be off screen into view, or move keyboard focus straight to it. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';
  import type { IGridLayoutApi } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state(Array.from({ length: 12 }, (_, index) => ({ i: `item-${index + 1}`, x: (index % 3) * 4, y: Math.floor(index / 3) * 2, w: 4, h: 2 })));
  let grid = $state<IGridLayoutApi>();
  let target = $state('item-12');
</script>

<p>The grid is in a short scrolling box. Pick an item and jump to it.</p>
<div class="toolbar">
  <label>
    Item
    <select bind:value={target}>
      {#each layout as entry (entry.i)}<option value={entry.i}>{entry.i}</option>{/each}
    </select>
  </label>
  <button type="button" onclick={() => grid?.scrollToItem(target)}>Scroll to item</button>
  <button type="button" onclick={() => grid?.focusItem(target)}>Focus item</button>
</div>
<div style="height: 240px; overflow: auto;">
  <GridLayout bind:this={grid} bind:layout rowHeight={60}>
    {#each layout as entry (entry.i)}
      <GridItem i={entry.i}>
        {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
      </GridItem>
    {/each}
  </GridLayout>
</div>
