<script lang="ts">
  /** Events: every callback of the grid, written to a log as it fires. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
  ]);
  let log: string[] = $state([]);

  /** Adds a line to the top of the log, keeping the last eight. */
  function note(line: string): void {
    log = [line, ...log].slice(0, 8);
  }
</script>

<p>Drag and resize, and read the log.</p>
<GridLayout
  bind:layout
  rowHeight={60}
  showResizeHandles
  onItemMove={(i, x, y) => note(`move ${i} to ${x},${y}`)}
  onItemMoved={(i, x, y) => note(`moved ${i} to ${x},${y}`)}
  onItemResize={(i, h, w) => note(`resize ${i} to ${w}x${h}`)}
  onItemResized={(i, h, w) => note(`resized ${i} to ${w}x${h}`)}
  onLayoutUpdated={(next) => note(`layout updated (${next.length} items)`)}
>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
<ul aria-label="Event log">
  {#each log as line, index (index)}<li>{line}</li>{/each}
</ul>
