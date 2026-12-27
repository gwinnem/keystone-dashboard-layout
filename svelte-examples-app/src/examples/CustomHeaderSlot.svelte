<script lang="ts">
  /** Custom header: the `header` snippet of an item draws its title bar; the body is the `children` snippet. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'sales', x: 0, y: 0, w: 6, h: 3 },
    { i: 'traffic', x: 6, y: 0, w: 6, h: 3 },
  ]);
</script>

<p>Each item has its own header; the state tells the header whether the item is being dragged.</p>
<GridLayout bind:layout rowHeight={60}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet header(item, state)}
        <div class="cell" style="font-weight: 600;">{item.i}{state.isDragging ? ' (moving)' : ''}</div>
      {/snippet}
      {#snippet children(item)}<div class="cell">Body of {item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
