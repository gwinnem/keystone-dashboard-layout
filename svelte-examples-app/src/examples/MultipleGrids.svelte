<script lang="ts">
  /** Multiple grids: independent grids on one page, each with its own layout and no effect on the others. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let first: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 6, h: 2 },
    { i: 'b', x: 6, y: 0, w: 6, h: 2 },
  ]);
  let second: TLayout = $state([
    { i: 'c', x: 0, y: 0, w: 4, h: 2 },
    { i: 'd', x: 4, y: 0, w: 4, h: 2 },
    { i: 'e', x: 8, y: 0, w: 4, h: 2 },
  ]);
</script>

<p>Dragging in one grid never touches the other.</p>
<h3>First grid</h3>
<GridLayout bind:layout={first} rowHeight={50}>
  {#each first as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
<h3>Second grid</h3>
<GridLayout bind:layout={second} rowHeight={50}>
  {#each second as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
