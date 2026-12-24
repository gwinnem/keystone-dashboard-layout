<script module lang="ts">
  /** What the parent holds at one moment. */
  export interface IParentState {
    selected: (string | number)[];
    maximized: string | number | null;
  }

  /** Changes the parent's state from outside the grid. */
  export interface IParentControl {
    setSelected: (ids: (string | number)[]) => void;
    setMaximized: (id: string | number | null) => void;
  }
</script>

<script lang="ts">
  /**
   * Test harness for the two-way bindings: the parent owns the layout, the selection and the maximized item as state and binds
   * them to the grid. It reports every value the parent holds, and hands the test setters to change them from the parent's side.
   */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from '../../src/index';
  import type { IGridLayoutProps } from '../../src/index';

  interface IBoundStateGridProps extends Omit<IGridLayoutProps, 'layout' | 'selectedItems' | 'maximizedItem'> {
    initial: TLayout;
    onState?: (state: IParentState) => void;
    control?: (control: IParentControl) => void;
  }

  let { initial, onState, control, ...rest }: IBoundStateGridProps = $props();

  // svelte-ignore state_referenced_locally
  let layout = $state(initial);
  let selected = $state<(string | number)[]>([]);
  let maximized = $state<string | number | null>(null);

  $effect(() => {
    onState?.({ selected: [...selected], maximized });
  });

  $effect(() => {
    control?.({
      setSelected: ids => {
        selected = ids;
      },
      setMaximized: id => {
        maximized = id;
      },
    });
  });
</script>

<GridLayout bind:layout bind:selectedItems={selected} bind:maximizedItem={maximized} {...rest}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i} />
  {/each}
</GridLayout>
