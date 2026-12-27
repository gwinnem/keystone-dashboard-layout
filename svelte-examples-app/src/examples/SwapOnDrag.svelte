<script lang="ts">
  /** Swap on drag: with `collisionMode="swap"` an item dropped on exactly one other item trades places with it instead of pushing it away. */
  import type { TCollisionMode, TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
    { i: 'c', x: 8, y: 0, w: 4, h: 2 },
  ]);
  let collisionMode: TCollisionMode = $state('swap');
</script>

<p>Drag item a onto item b.</p>
<div class="toolbar">
  <label>
    Collision mode
    <select bind:value={collisionMode}>
      <option value="swap">swap</option>
      <option value="push">push</option>
    </select>
  </label>
</div>
<GridLayout bind:layout rowHeight={60} {collisionMode}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
