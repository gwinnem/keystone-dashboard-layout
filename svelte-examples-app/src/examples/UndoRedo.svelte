<script lang="ts">
  /** Undo and redo of layout changes, with Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
  ]);
  let grid = $state.raw<ReturnType<typeof GridLayout>>();
</script>

<p>Move or resize an item, then undo it with the buttons or with Ctrl/Cmd+Z while an item has focus.</p>
<div class="toolbar">
  <button type="button" onclick={() => grid?.undo()}>Undo</button>
  <button type="button" onclick={() => grid?.redo()}>Redo</button>
  <button type="button" onclick={() => grid?.clearHistory()}>Clear history</button>
</div>
<GridLayout bind:this={grid} bind:layout enableUndoRedo rowHeight={60}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
