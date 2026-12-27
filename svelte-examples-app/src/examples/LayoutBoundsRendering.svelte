<script lang="ts">
  /** Layout bounds and rendering options: `maxRows`, `useCssTransforms`, `isBounded` and `showGridLines` together. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
    { i: 'c', x: 8, y: 0, w: 4, h: 2 },
  ]);
  let maxRows = $state(4);
  let useCssTransforms = $state(true);
  let isBounded = $state(false);
  let showGridLines = $state(true);
</script>

<p>No item can be moved or resized below row {maxRows}.</p>
<div class="toolbar">
  <label>Max rows <input type="number" min="2" max="12" bind:value={maxRows} /></label>
  <label><input type="checkbox" bind:checked={useCssTransforms} /> CSS transforms</label>
  <label><input type="checkbox" bind:checked={isBounded} /> Bounded</label>
  <label><input type="checkbox" bind:checked={showGridLines} /> Grid lines</label>
</div>
<GridLayout bind:layout rowHeight={60} {maxRows} {useCssTransforms} {isBounded} {showGridLines} showResizeHandles>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
