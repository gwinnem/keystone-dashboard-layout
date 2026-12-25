<script lang="ts">
  /** Alignment guides, spacing guides and snapping to the edges of other items, all shown while an item is dragged or resized. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 3, h: 2 },
    { i: 'b', x: 5, y: 0, w: 3, h: 2 },
    { i: 'c', x: 2, y: 3, w: 3, h: 2 },
  ]);
  let showAlignmentGuides = $state(true);
  let showSpacingGuides = $state(true);
  let snapToGrid = $state(true);
</script>

<p>Drag item c near the edges of a and b: guides appear, and with snapping on the item locks onto them.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={showAlignmentGuides} /> Alignment guides</label>
  <label><input type="checkbox" bind:checked={showSpacingGuides} /> Spacing guides</label>
  <label><input type="checkbox" bind:checked={snapToGrid} /> Snap to the edges of other items</label>
</div>
<GridLayout bind:layout {showAlignmentGuides} {showSpacingGuides} {snapToGrid} snapThreshold={1} rowHeight={60}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
