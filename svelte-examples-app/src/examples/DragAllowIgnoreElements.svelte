<script lang="ts">
  /** Allow and ignore elements: `dragAllowFrom` limits a drag to one part of the item, `dragIgnoreFrom` keeps controls from starting it. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 6, h: 3 },
    { i: 'b', x: 6, y: 0, w: 6, h: 3 },
  ]);
  let clicks = $state(0);
</script>

<p>Item a drags only by its title. Item b drags anywhere except on the button.</p>
<GridLayout bind:layout rowHeight={60}>
  <GridItem i="a" dragAllowFrom=".drag-title">
    {#snippet children()}
      <div class="cell"><span class="drag-title">Drag me by this title</span></div>
    {/snippet}
  </GridItem>
  <GridItem i="b" dragIgnoreFrom=".no-drag">
    {#snippet children()}
      <div class="cell">
        <button type="button" class="no-drag" onclick={() => (clicks += 1)}>Clicked {clicks} times</button>
      </div>
    {/snippet}
  </GridItem>
</GridLayout>
