<script lang="ts">
  /** Per-item auto height: `autoHeight` on one item makes it as tall as its content, following the content as it changes. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'fixed', x: 0, y: 0, w: 6, h: 2 },
    { i: 'auto', x: 6, y: 0, w: 6, h: 2 },
  ]);
  let lines = $state(2);
</script>

<p>The right item grows with its text; the left one keeps its size.</p>
<div class="toolbar">
  <button type="button" onclick={() => (lines += 1)}>Add a line</button>
  <button type="button" onclick={() => (lines = Math.max(1, lines - 1))}>Remove a line</button>
</div>
<GridLayout bind:layout rowHeight={60}>
  <GridItem i="fixed">
    {#snippet children()}<div class="cell">Fixed height</div>{/snippet}
  </GridItem>
  <GridItem i="auto" autoHeight>
    {#snippet children()}
      <div class="cell">
        {#each Array.from({ length: lines }, (_, index) => index) as line (line)}<p>Line {line + 1}</p>{/each}
      </div>
    {/snippet}
  </GridItem>
</GridLayout>
