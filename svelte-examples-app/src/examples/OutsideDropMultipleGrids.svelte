<script lang="ts">
  /** Drop from outside onto several grids: the same draggable chips can be dropped on either grid, each of which builds its own item. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let first: TLayout = $state([{ i: 'a', x: 0, y: 0, w: 4, h: 2 }]);
  let second: TLayout = $state([{ i: 'b', x: 0, y: 0, w: 4, h: 2 }]);
  let counter = 0;

  /** Starts a native drag that carries the item as JSON. */
  function dragStart(event: DragEvent, id: string): void {
    event.dataTransfer?.setData('text/plain', JSON.stringify({ i: id }));
  }

  /** Adds a dropped item to a layout; the id is made unique so the same chip can be dropped twice. */
  function drop(layout: TLayout, item: { i: string | number; x: number; y: number; w: number; h: number }): TLayout {
    counter += 1;
    return [...layout, { ...item, i: `${item.i}-${counter}` }];
  }
</script>

<p>Drag a chip onto either grid.</p>
<div class="toolbar">
  {#each ['red', 'green', 'blue'] as chip (chip)}
    <span draggable="true" ondragstart={(event) => dragStart(event, chip)} class="chip" role="button" tabindex="0">{chip}</span>
  {/each}
</div>
<h3>First grid</h3>
<GridLayout bind:layout={first} rowHeight={50} allowOutsideDrop onItemDroppedFromOutside={(item) => (first = drop(first, item))}>
  {#each first as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
<h3>Second grid</h3>
<GridLayout bind:layout={second} rowHeight={50} allowOutsideDrop onItemDroppedFromOutside={(item) => (second = drop(second, item))}>
  {#each second as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
