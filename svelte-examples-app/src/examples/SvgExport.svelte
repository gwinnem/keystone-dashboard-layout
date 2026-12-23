<script lang="ts">
  /** Exporting the current layout as an SVG picture. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 1 },
  ]);
  let grid = $state.raw<ReturnType<typeof GridLayout>>();
  let svg = $state('');
</script>

<p>Rearrange the items, then export.</p>
<div class="toolbar">
  <button type="button" onclick={() => (svg = grid?.exportLayoutAsSvg({ itemFill: '#bfdbfe' }) ?? '')}>Export SVG</button>
</div>
<GridLayout bind:this={grid} bind:layout rowHeight={60}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
{#if svg}
  <h2>Result</h2>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  <div>{@html svg}</div>
  <pre class="output">{svg}</pre>
{/if}
