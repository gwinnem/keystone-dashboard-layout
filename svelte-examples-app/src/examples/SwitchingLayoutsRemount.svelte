<script lang="ts">
  /** Switching layouts: replacing the bound layout swaps what the grid shows; a `{#key}` block remounts the grid for a clean start. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  const overview: TLayout = [
    { i: 'a', x: 0, y: 0, w: 6, h: 2 },
    { i: 'b', x: 6, y: 0, w: 6, h: 2 },
  ];
  const detail: TLayout = [
    { i: 'x', x: 0, y: 0, w: 4, h: 3 },
    { i: 'y', x: 4, y: 0, w: 4, h: 3 },
    { i: 'z', x: 8, y: 0, w: 4, h: 3 },
  ];

  let name = $state('overview');
  let layout: TLayout = $state(structuredClone(overview));

  /** Shows another layout; the grid is created again because the `{#key}` block follows the name. */
  function show(next: string): void {
    name = next;
    layout = structuredClone(next === 'overview' ? overview : detail);
  }
</script>

<p>Each switch replaces the layout and creates a new grid. Showing: <strong>{name}</strong>.</p>
<div class="toolbar">
  <button type="button" onclick={() => show('overview')}>Overview</button>
  <button type="button" onclick={() => show('detail')}>Detail</button>
</div>
{#key name}
  <GridLayout bind:layout rowHeight={60}>
    {#each layout as entry (entry.i)}
      <GridItem i={entry.i}>
        {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
      </GridItem>
    {/each}
  </GridLayout>
{/key}
