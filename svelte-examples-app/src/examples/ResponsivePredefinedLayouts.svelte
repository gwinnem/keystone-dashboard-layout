<script lang="ts">
  /** Predefined responsive layouts: a layout per breakpoint, supplied up front through `bind:layouts`, so no breakpoint is generated. */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  const wide: TLayout = [
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2 },
    { i: 'c', x: 8, y: 0, w: 4, h: 2 },
  ];
  const narrow: TLayout = [
    { i: 'a', x: 0, y: 0, w: 2, h: 2 },
    { i: 'b', x: 0, y: 2, w: 2, h: 2 },
    { i: 'c', x: 0, y: 4, w: 2, h: 2 },
  ];

  let layout: TLayout = $state(structuredClone(wide));
  let layouts: Record<string, TLayout> = $state({ lg: structuredClone(wide), xxs: structuredClone(narrow) });
  let breakpoint = $state('');
</script>

<p>Custom breakpoints always name all seven keys (<code>xxl</code> to <code>xxs</code>). Narrow the window below 300px: the items stack in the layout prepared for <code>xxs</code>. Current breakpoint: <strong>{breakpoint || 'not measured yet'}</strong>.</p>
<GridLayout
  bind:layout
  bind:layouts
  rowHeight={60}
  responsive
  breakpoints={{ xxl: 3000, xl: 2000, lg: 600, md: 500, sm: 400, xs: 300, xxs: 0 }}
  cols={{ xxl: 12, xl: 12, lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
  onBreakpointChanged={(name) => (breakpoint = name)}
>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
