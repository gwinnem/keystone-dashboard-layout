<script lang="ts">
  /**
   * Accepting a drag: `outsideDropAccept` decides, from the drag's `DataTransfer`, whether the grid takes it. A browser only shows the
   * types of a drag until the drop, so the chips mark their kind with a type of their own.
   */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  let layout: TLayout = $state([{ i: 'start', x: 0, y: 0, w: 4, h: 2 }]);
  let counter = 0;

  /** Starts a native drag that carries a JSON payload and a type that names its kind. */
  function dragStart(event: DragEvent, kind: string): void {
    event.dataTransfer?.setData('text/plain', JSON.stringify({ i: kind }));
    event.dataTransfer?.setData(`application/x-widget-${kind}`, kind);
  }

  /** Takes a drag only when it is a chart widget. */
  const acceptCharts = (dataTransfer: DataTransfer | null): boolean => dataTransfer?.types.includes('application/x-widget-chart') === true;
</script>

<p>This grid only accepts the chart widget. The note widget is ignored.</p>
<div class="toolbar">
  <span draggable="true" ondragstart={(event) => dragStart(event, 'chart')} class="chip" role="button" tabindex="0">chart widget</span>
  <span draggable="true" ondragstart={(event) => dragStart(event, 'note')} class="chip" role="button" tabindex="0">note widget</span>
</div>
<GridLayout
  bind:layout
  rowHeight={50}
  allowOutsideDrop
  outsideDropAccept={acceptCharts}
  onItemDroppedFromOutside={(item) => {
    counter += 1;
    layout = [...layout, { ...item, i: `${item.i}-${counter}` }];
  }}
>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
