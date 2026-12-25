<script lang="ts">
  /** Compaction and collisions: how the grid closes gaps (`compactType`) and what a drop on another item does (`collisionMode`, `preventCollision`). */
  import { ECompactType } from 'keystone-dashboard-layout-core';
  import type { TCollisionMode, TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 3, h: 2 },
    { i: 'b', x: 3, y: 0, w: 3, h: 2 },
    { i: 'c', x: 6, y: 1, w: 3, h: 2 },
    { i: 'd', x: 0, y: 3, w: 3, h: 2 },
  ]);
  let compactType: ECompactType = $state(ECompactType.VERTICAL);
  let collisionMode: TCollisionMode = $state('push');
  let preventCollision = $state(false);
</script>

<p>Drag an item onto another one, then change how the grid closes gaps and resolves the collision.</p>
<div class="toolbar">
  <label>
    Compaction
    <select bind:value={compactType}>
      <option value={ECompactType.VERTICAL}>Vertical</option>
      <option value={ECompactType.HORIZONTAL}>Horizontal</option>
      <option value={ECompactType.NONE}>None</option>
    </select>
  </label>
  <label>
    Collision
    <select bind:value={collisionMode}>
      <option value="push">Push</option>
      <option value="swap">Swap</option>
    </select>
  </label>
  <label><input type="checkbox" bind:checked={preventCollision} /> Prevent collision</label>
</div>
<GridLayout bind:layout {compactType} {collisionMode} {preventCollision} rowHeight={60}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
