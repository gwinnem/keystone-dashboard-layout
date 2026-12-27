<script lang="ts">
  /** Close button: `showCloseButton` puts a button on every editable item; the item reports the press and the consumer removes it. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
    { i: 'c', x: 8, y: 0, w: 4, h: 2, isStatic: true },
  ]);
  let showCloseButton = $state(true);
  let removed = $state('Nothing removed yet.');

  /** Takes the item out of the layout. */
  function remove(id: string | number): void {
    layout = layout.filter((entry) => entry.i !== id);
    removed = `Removed item ${id}.`;
  }
</script>

<p>Item c is static, so it has no close button.</p>
<div class="toolbar">
  <label><input type="checkbox" bind:checked={showCloseButton} /> Close buttons</label>
  <span role="status">{removed}</span>
</div>
<GridLayout bind:layout rowHeight={60} {showCloseButton}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i} onRemoveItem={remove}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
