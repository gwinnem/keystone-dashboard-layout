<script lang="ts">
  /** Transition duration and easing: `transitionDurationMs` and `transitionTimingFunction` shape how items glide to their new cells. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
    { i: 'c', x: 8, y: 0, w: 4, h: 2 },
  ]);
  let transitionDurationMs = $state(600);
  let transitionTimingFunction = $state('ease-in-out');
</script>

<p>Drag an item onto another and watch the other one move.</p>
<div class="toolbar">
  <label>Duration <input type="range" min="0" max="1500" step="50" bind:value={transitionDurationMs} /> {transitionDurationMs}ms</label>
  <label>
    Easing
    <select bind:value={transitionTimingFunction}>
      <option value="linear">linear</option>
      <option value="ease">ease</option>
      <option value="ease-in-out">ease-in-out</option>
      <option value="cubic-bezier(0.34, 1.56, 0.64, 1)">overshoot</option>
    </select>
  </label>
</div>
<GridLayout bind:layout rowHeight={60} {transitionDurationMs} {transitionTimingFunction}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
