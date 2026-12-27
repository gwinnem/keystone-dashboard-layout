<script lang="ts">
  /** Spacing indicators: `showSpacingGuides` labels the gap, in columns or rows, between a dragged item and its neighbours. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { ECompactType } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 3, h: 2 },
    { i: 'b', x: 8, y: 0, w: 3, h: 2 },
    { i: 'c', x: 4, y: 4, w: 3, h: 2 },
  ]);
  let showSpacingGuides = $state(true);
</script>

<p>Drag an item: a label shows the gap to the nearest item on each side.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={showSpacingGuides} /> Spacing guides</label>
</div>
<GridLayout bind:layout rowHeight={50} {showSpacingGuides} compactType={ECompactType.NONE}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
