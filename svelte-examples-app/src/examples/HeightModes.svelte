<script lang="ts">
  /** Height modes: `heightMode` is `auto` (as tall as the items), `fixed` (the CSS decides), `scroll` (fixed, scrolls) or `fit` (fills the parent). */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';
  import type { THeightMode } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 6, h: 3 },
    { i: 'b', x: 6, y: 0, w: 6, h: 3 },
    { i: 'c', x: 0, y: 3, w: 12, h: 3 },
  ]);
  let heightMode: THeightMode = $state('scroll');
</script>

<p>The box below is 240px tall. The mode decides what the grid does with items taller than that.</p>
<div class="toolbar">
  <label>
    Height mode
    <select bind:value={heightMode}>
      <option value="auto">auto</option>
      <option value="fixed">fixed</option>
      <option value="scroll">scroll</option>
      <option value="fit">fit</option>
    </select>
  </label>
</div>
<div style="height: 240px; border: 1px dashed #888;">
  <GridLayout bind:layout rowHeight={60} {heightMode}>
    {#each layout as entry (entry.i)}
      <GridItem i={entry.i}>
        {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
      </GridItem>
    {/each}
  </GridLayout>
</div>
