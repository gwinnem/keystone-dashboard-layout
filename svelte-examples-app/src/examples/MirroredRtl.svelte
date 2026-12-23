<script lang="ts">
  /** A right-to-left grid: items anchor to the right, the arrow keys follow the visual direction. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 3, h: 2 },
  ]);
</script>

<div dir="rtl">
  <p>The first item sits at the right edge. Focus an item and press the left arrow: it moves left.</p>
  <GridLayout bind:layout isMirrored showMaximizeButton rowHeight={60}>
    {#each layout as entry (entry.i)}
      <GridItem i={entry.i}>
        {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
      </GridItem>
    {/each}
  </GridLayout>
</div>
