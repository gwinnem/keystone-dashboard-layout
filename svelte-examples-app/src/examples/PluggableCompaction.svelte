<script lang="ts">
  /** Pluggable compaction: the `compactor` prop replaces the built-in compaction with your own; here one that leaves items where they are dropped. */
  import { ECompactType, getCompactor } from 'keystone-dashboard-layout-core';
  import type { ICompactor, TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
    { i: 'c', x: 8, y: 0, w: 4, h: 2 },
  ]);
  let custom = $state(true);
  /** A compactor is any object with the `ICompactor` shape; this one copies the one that does nothing. */
  const freePlacement: ICompactor = { ...getCompactor(ECompactType.NONE) };
</script>

<p>With the custom compactor an item stays where it is dropped; without it the grid pulls items up.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={custom} /> Custom compactor</label>
</div>
<GridLayout bind:layout rowHeight={60} compactor={custom ? freePlacement : null}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
