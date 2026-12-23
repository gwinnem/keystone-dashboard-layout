<script lang="ts">
  /** Maximize and restore, with the built-in button, a bound `maximizedItem` and the methods. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
  ]);
  let maximizedItem: string | number | null = $state(null);
</script>

<p>Use the button in an item's corner, or the buttons below. Escape restores.</p>
<div class="toolbar">
  <button type="button" onclick={() => (maximizedItem = 'a')}>Maximize a</button>
  <button type="button" onclick={() => (maximizedItem = null)}>Restore</button>
</div>
<GridLayout bind:layout bind:maximizedItem showMaximizeButton rowHeight={80}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
<p>Maximized: {maximizedItem ?? 'none'}</p>
