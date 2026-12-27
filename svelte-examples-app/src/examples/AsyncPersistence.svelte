<script lang="ts">
  /** Asynchronous persistence: the layout is saved to and loaded from a slow, asynchronous store, with the loading and saving state shown. */
  import { createMemoryAsyncStorage } from 'keystone-dashboard-layout-core';
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout, useAsyncLayoutStorage } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
    { i: 'c', x: 8, y: 0, w: 4, h: 2 },
  ]);

  const storage = createMemoryAsyncStorage();
  const persistence = useAsyncLayoutStorage('async-example', { get: () => layout, set: (next: TLayout) => (layout = next) }, storage);
</script>

<p>Move an item, save, move it again and load: the layout comes back from the store, not from memory.</p>
<div class="toolbar">
  <button type="button" onclick={() => persistence.save()}>Save</button>
  <button type="button" onclick={() => persistence.load()}>Load</button>
  <span role="status">{persistence.isLoading ? 'Loading…' : persistence.isSaving ? 'Saving…' : 'Idle'}</span>
  {#if persistence.error}<span role="alert">{String(persistence.error)}</span>{/if}
</div>
<GridLayout bind:layout rowHeight={60}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
