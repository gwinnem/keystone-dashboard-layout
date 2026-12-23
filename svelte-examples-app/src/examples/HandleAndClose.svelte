<script lang="ts">
  /** A custom header with a `DragHandle` that is the only thing that starts a drag, and a `CloseButton` that removes the item. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { CloseButton, DragHandle, GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
  ]);
</script>

<p>Only the handle drags an item. The close button removes it.</p>
<GridLayout bind:layout rowHeight={60}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i} dragAllowFrom=".kdl-draggable-handle">
      {#snippet header()}
        <DragHandle text="Move" label="Move this panel" />
        <CloseButton i={entry.i} onClose={(id) => (layout = layout.filter((other) => other.i !== id))} />
      {/snippet}
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
