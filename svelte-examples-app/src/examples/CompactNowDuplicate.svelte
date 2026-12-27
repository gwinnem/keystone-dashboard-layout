<script lang="ts">
  /** Compact now, rearrange and duplicate: the three layout methods of a bound `GridLayout`. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { ECompactType } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';
  import type { IGridLayoutApi } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 6, y: 4, w: 4, h: 2 },
    { i: 'c', x: 2, y: 8, w: 4, h: 2 },
  ]);
  let grid = $state<IGridLayoutApi>();
  let last = $state('');
</script>

<p>Compaction is off, so the items stay scattered until "Compact now".</p>
<div class="toolbar">
  <button type="button" onclick={() => grid?.compactNow()}>Compact now</button>
  <button type="button" onclick={() => grid?.rearrange()}>Rearrange</button>
  <button type="button" onclick={() => (last = `Copy: ${String(grid?.duplicateItem('a'))}`)}>Duplicate item a</button>
  <span role="status">{last}</span>
</div>
<GridLayout bind:this={grid} bind:layout rowHeight={40} compactType={ECompactType.NONE}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
