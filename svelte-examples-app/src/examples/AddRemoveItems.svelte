<script lang="ts">
  /** Add and remove items: the consumer owns the layout, so adding is a push and removing is a filter; the grid compacts the result. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: '1', x: 0, y: 0, w: 4, h: 2 },
    { i: '2', x: 4, y: 0, w: 4, h: 2 },
  ]);
  let counter = 2;

  /** Adds an item below the others; `y: Infinity` lets the compaction find its row. */
  function add(): void {
    counter += 1;
    layout = [...layout, { i: String(counter), x: (layout.length * 4) % 12, y: Infinity, w: 4, h: 2 }];
  }

  /** Takes an item out of the layout; the grid never removes an item by itself. */
  function remove(id: string | number): void {
    layout = layout.filter((entry) => entry.i !== id);
  }
</script>

<p>Add puts a new item at the bottom; the close button on an item removes it.</p>
<div class="toolbar">
  <button type="button" onclick={add}>Add item</button>
  <span>{layout.length} items</span>
</div>
<GridLayout bind:layout rowHeight={60} showCloseButton>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i} onRemoveItem={remove}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
