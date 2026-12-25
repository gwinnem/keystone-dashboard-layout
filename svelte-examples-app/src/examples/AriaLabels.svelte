<script lang="ts">
  /** Localised ARIA strings: a grid-wide override of `ariaLabels`, one on a layout entry, and one on a close button. */
  import { DEFAULT_ARIA_LABELS } from 'keystone-dashboard-layout-core';
  import type { IGridAriaLabels, TLayout } from 'keystone-dashboard-layout-core';
  import { CloseButton, GridItem, GridLayout } from 'keystone-dashboard-layout-svelte';

  /** Item b carries its own role description in its layout entry; the rest comes from the grid. */
  let layout: TLayout = $state([
    { i: 'a', x: 0, y: 0, w: 4, h: 2 },
    { i: 'b', x: 4, y: 0, w: 4, h: 2, ariaLabels: { itemRoleDescription: 'Spesielt panel' } },
  ]);

  /** The grid-wide labels: the English defaults, with Norwegian text for the strings that are read out. */
  const gridLabels: IGridAriaLabels = {
    ...DEFAULT_ARIA_LABELS,
    itemRoleDescription: 'Panel som kan flyttes og endres',
    moveInstruction: 'Bruk piltastene for å flytte.',
    resizeInstruction: 'Bruk shift og piltastene for å endre størrelse.',
    closeButton: 'Lukk panelet',
  };
  /** Item b's close button overrides the grid's label. */
  const specialClose: IGridAriaLabels = { closeButton: 'Fjern det spesielle panelet' };
</script>

<p>
  Inspect the items: the role description and the hidden move and resize instructions are in Norwegian, item b has a role description
  of its own, and so has its close button.
</p>
<GridLayout bind:layout ariaLabels={gridLabels} rowHeight={60}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i}>
      {#snippet header()}
        <CloseButton
          i={entry.i}
          ariaLabels={entry.i === 'b' ? specialClose : undefined}
          onClose={(id) => (layout = layout.filter((other) => other.i !== id))}
        />
      {/snippet}
      {#snippet children(item)}<div class="cell">{item.i}</div>{/snippet}
    </GridItem>
  {/each}
</GridLayout>
