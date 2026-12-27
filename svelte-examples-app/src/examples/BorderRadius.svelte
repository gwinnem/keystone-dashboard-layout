<script lang="ts">
  /** Border radius: rounded corners for every item (`useBorderRadius`, `borderRadiusPx`). */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
    { i: 'c', x: 8, y: 0, w: 4, h: 2 },
  ]);
  let useBorderRadius = $state(true);
  let borderRadiusPx = $state(16);
</script>

<p>Change the radius, or switch it off.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={useBorderRadius} /> Rounded corners</label>
  <label>Radius <input type="range" min="0" max="40" bind:value={borderRadiusPx} /> {borderRadiusPx}px</label>
</div>
<GridLayout bind:layout rowHeight={60} {useBorderRadius} {borderRadiusPx}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
