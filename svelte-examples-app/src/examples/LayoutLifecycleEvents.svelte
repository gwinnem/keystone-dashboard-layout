<script lang="ts">
  /** Layout lifecycle: the callbacks that report the layout itself changing (an edit, a new breakpoint, a selection, a maximize). */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
    { i: 'c', x: 8, y: 0, w: 4, h: 2 },
  ]);
  let log: string[] = $state([]);

  /** Adds a line to the top of the log, keeping the last eight. */
  function note(line: string): void {
    log = [line, ...log].slice(0, 8);
  }
</script>

<p>Click an item with Ctrl to select it, press the maximize button, or drag one: each reports itself.</p>
<GridLayout
  bind:layout
  rowHeight={60}
  multiSelect
  showMaximizeButton
  onLayoutUpdated={(next) => note(`layout updated: ${next.map((entry) => `${entry.i}@${entry.x},${entry.y}`).join(' ')}`)}
  onSelectionChanged={(ids) => note(`selection: ${ids.join(', ') || 'none'}`)}
  onMaximizedItemUpdate={(id) => note(`maximized: ${id ?? 'none'}`)}
  onBreakpointChanged={(breakpoint) => note(`breakpoint: ${breakpoint}`)}
>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
<ul aria-label="Lifecycle log">
  {#each log as line, index (index)}<li>{line}</li>{/each}
</ul>
