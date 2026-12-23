<script lang="ts">
  /** Dropping something from outside the grid. The payload must be a JSON object with an `i`; the app adds the item. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([{ i: 'a', x: 0, y: 0, w: 4, h: 2 }]);
  let count = $state(0);
</script>

<div
  class="dropzone-source"
  role="button"
  tabindex="0"
  draggable="true"
  ondragstart={(event) => event.dataTransfer?.setData('text/plain', JSON.stringify({ i: `new-${count}` }))}
>Drag me into the grid</div>
<GridLayout
  bind:layout
  allowOutsideDrop
  rowHeight={60}
  onItemDroppedFromOutside={(item) => {
    layout = [...layout, item];
    count += 1;
  }}
>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
