<script lang="ts">
  /** Saving, loading and named presets with `useLayoutStorage` and `useLayoutPresets`. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout, useLayoutPresets, useLayoutStorage } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
  ]);
  const accessor = {
    get: (): TLayout => layout,
    set: (next: TLayout): void => {
      layout = next;
    },
  };
  const storage = useLayoutStorage('svelte-example-layout', accessor, { autoLoad: true, autoSave: true, debounceMs: 300 });
  const presets = useLayoutPresets('svelte-example-presets', accessor);
  let name = $state('my preset');
  let names = $state(presets.listPresets());

  const save = (): void => {
    presets.savePreset(name);
    names = presets.listPresets();
  };
</script>

<p>The layout is saved as you change it and restored on reload. Presets keep named layouts.</p>
<div class="toolbar">
  <button type="button" onclick={() => storage.clear()}>Forget the saved layout</button>
  <input bind:value={name} aria-label="Preset name" />
  <button type="button" onclick={save}>Save preset</button>
  {#each names as preset (preset)}
    <button type="button" onclick={() => presets.loadPreset(preset)}>Load {preset}</button>
  {/each}
</div>
<GridLayout bind:layout rowHeight={60}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
