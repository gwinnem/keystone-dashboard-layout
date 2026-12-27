<script lang="ts">
  /** Resize direction toggles: switch the eight resize handles on and off, grid-wide, with `resizeHandles`. */
  import type { TLayout, TResizeHandle } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  const all: TResizeHandle[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

  let layout: TLayout = $state([
    { i: 'a', x: 2, y: 1, w: 4, h: 3 },
    { i: 'b', x: 6, y: 1, w: 4, h: 3 },
  ]);
  let enabled: TResizeHandle[] = $state([...all]);
</script>

<p>Untick a direction to take that handle away from every item.</p>
<fieldset class="toolbar">
  <legend>Resize handles</legend>
  {#each all as handle (handle)}
    <label><input type="checkbox" value={handle} bind:group={enabled} /> {handle}</label>
  {/each}
</fieldset>
<GridLayout bind:layout rowHeight={60} resizeHandles={enabled} showResizeHandles>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
