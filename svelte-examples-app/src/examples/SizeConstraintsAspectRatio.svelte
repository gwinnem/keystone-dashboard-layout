<script lang="ts">
  /** Size constraints and aspect ratio: `minW`, `maxW`, `minH` and `maxH` limit a resize, and `preserveAspectRatio` keeps the shape. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'limited', x: 0, y: 0, w: 4, h: 3, minW: 2, maxW: 6, minH: 2, maxH: 4 },
    { i: 'ratio', x: 6, y: 0, w: 4, h: 3 },
  ]);
  let preserveAspectRatio = $state(true);
</script>

<p>"limited" stays between 2 and 6 columns and 2 and 4 rows. "ratio" keeps its shape while it is resized.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={preserveAspectRatio} /> Keep the aspect ratio of "ratio"</label>
</div>
<GridLayout bind:layout rowHeight={60} showResizeHandles>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i} preserveAspectRatio={entry.i === 'ratio' ? preserveAspectRatio : false}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
