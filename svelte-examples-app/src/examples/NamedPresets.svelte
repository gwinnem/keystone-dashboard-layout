<script lang="ts">
  /** Named presets: `useLayoutPresets` keeps several named layouts under one key, so a user can switch between them. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout, useLayoutPresets } from 'keystone-dashboard-layout-svelte';

  const wide: TLayout = [
    { i: 'a', x: 0, y: 0, w: 12, h: 2 },
    { i: 'b', x: 0, y: 2, w: 6, h: 2 },
    { i: 'c', x: 6, y: 2, w: 6, h: 2 },
  ];
  const columns: TLayout = [
    { i: 'a', x: 0, y: 0, w: 4, h: 4 },
    { i: 'b', x: 4, y: 0, w: 4, h: 4 },
    { i: 'c', x: 8, y: 0, w: 4, h: 4 },
  ];

  let layout: TLayout = $state(structuredClone(wide));
  const presets = useLayoutPresets('named-presets-example', { get: (): TLayout => layout, set: (next: TLayout): void => (layout = next) });
  let names = $state(presets.listPresets());
  let name = $state('mine');

  /** Stores a layout under a name and refreshes the list. */
  function store(preset: string, value: TLayout): void {
    layout = structuredClone(value);
    presets.savePreset(preset);
    names = presets.listPresets();
  }
</script>

<p>Store the two ready-made layouts, move things around, store your own, and switch between them.</p>
<div class="toolbar">
  <button type="button" onclick={() => store('wide', wide)}>Store "wide"</button>
  <button type="button" onclick={() => store('columns', columns)}>Store "columns"</button>
  <input bind:value={name} aria-label="Preset name" />
  <button type="button" onclick={() => { presets.savePreset(name); names = presets.listPresets(); }}>Store current as preset</button>
</div>
<div class="toolbar">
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
