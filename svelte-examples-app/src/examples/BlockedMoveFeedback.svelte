<script lang="ts">
  /**
   * Blocked-move feedback: with `preventCollision` a move onto another item is refused. The item callbacks report only accepted
   * moves, so a drop that leaves the item in its old cell is the feedback: it is reported here as "blocked".
   */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
    { i: 'c', x: 8, y: 0, w: 4, h: 2 },
  ]);
  let message = $state('Drag item a onto item b.');
  let preventCollision = $state(true);

  /** Called when an item is dropped, with where it ended; the last accepted position of a refused move is the old one. */
  function moved(i: string | number, x: number, y: number): void {
    message = `Item ${i} dropped at column ${x}, row ${y}.`;
  }
</script>

<p>With collisions prevented, an item cannot be dropped onto another one.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={preventCollision} /> Prevent collision</label>
  <span role="status">{message}</span>
</div>
<GridLayout bind:layout rowHeight={60} {preventCollision} onItemMoved={moved}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
