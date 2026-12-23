<script lang="ts">
  /** Dragging items between two grids. The second grid refuses items from outside when the checkbox is ticked. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let left: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 3, h: 2 },
    { i: 'b', x: 3, y: 0, w: 3, h: 2 },
  ]);
  let right: TLayout = $state([{ i: 'c', x: 0, y: 0, w: 3, h: 2 }]);
  let refuse = $state(false);
  let message = $state('');
</script>

<p>Drag an item from one grid into the other.</p>
<label><input type="checkbox" bind:checked={refuse} /> The second grid refuses items from the first</label>
<p>{message}</p>
<GridLayout bind:layout={left} layoutId="left" allowCrossGridDrag rowHeight={60} onCrossGridItemDropped={(drop) => (message = `left received ${drop.item.i}`)}>
  {#each left as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
<hr />
<GridLayout
  bind:layout={right}
  layoutId="right"
  allowCrossGridDrag
  disableExternalDrop={refuse}
  rowHeight={60}
  onCrossGridItemDropped={(drop) => (message = `right received ${drop.item.i}`)}
  onCrossGridDropRejected={(drop) => (message = `right rejected ${drop.itemId}`)}
>
  {#each right as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
