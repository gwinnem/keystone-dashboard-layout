<script lang="ts">
  /** Custom drag placeholder: the `placeholder` snippet draws what marks the cell an item will land in. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
    { i: 'c', x: 8, y: 0, w: 4, h: 2 },
  ]);
</script>

<p>Drag an item: the dashed box shows where it will drop.</p>
<GridLayout bind:layout rowHeight={60}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
  {#snippet placeholder(item)}
    <div style="height: 100%; border: 3px dashed #2563eb; border-radius: 8px; display: grid; place-items: center; color: #1d4ed8;">Drop {item.i} here</div>
  {/snippet}
</GridLayout>
