<script lang="ts">
  /** Static items: an item with `isStatic` neither moves nor resizes, and the other items flow around it. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'locked', x: 4, y: 0, w: 4, h: 2, isStatic: true },
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 8, y: 0, w: 4, h: 2 },
  ]);

  /** Locks or unlocks item a. */
  function toggleLock(): void {
    layout = layout.map((entry) => (entry.i === 'a' ? { ...entry, isStatic: !entry.isStatic } : entry));
  }
</script>

<p>"locked" never moves. Drag another item across it and it goes around.</p>
<div class="toolbar">
  <button type="button" onclick={toggleLock}>Lock or unlock item a</button>
</div>
<GridLayout bind:layout rowHeight={60}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}{entry.isStatic ? ' (static)' : ''}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
