<script lang="ts">
  /** Styling through props and CSS custom properties: rounded items, transition speed, resize handle colour and static items. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
    { i: 'c', x: 8, y: 0, w: 4, h: 2, isStatic: true },
  ]);
  let useBorderRadius = $state(true);
  let borderRadiusPx = $state(16);
  let transitionDurationMs = $state(600);
  let resizeHandleColor = $state('#2563eb');
</script>

<p>The props set the custom properties of the grid. Drag item a over b to see the slow transition; item c is static.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={useBorderRadius} /> Rounded items</label>
  <label>Radius <input type="number" min="0" max="40" bind:value={borderRadiusPx} /></label>
  <label>Transition (ms) <input type="number" min="0" max="2000" step="100" bind:value={transitionDurationMs} /></label>
  <label>Handle colour <input type="color" bind:value={resizeHandleColor} /></label>
</div>
<GridLayout bind:layout {useBorderRadius} {borderRadiusPx} {transitionDurationMs} {resizeHandleColor} showResizeHandles rowHeight={60}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
