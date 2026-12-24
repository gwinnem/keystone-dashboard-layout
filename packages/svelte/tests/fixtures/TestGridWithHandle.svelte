<script lang="ts">
  /**
   * Test harness: a grid whose items carry a `DragHandle` in their content and start a drag only from it
   * (`dragAllowFrom=".kdl-draggable-handle"`). Lives in `tests/` so it is never published.
   */
  import { DragHandle, GridItem, GridLayout } from '../../src/index';
  import type { IGridLayoutProps } from '../../src/index';

  interface IHandleGridProps extends IGridLayoutProps {
    /** Called with the item id after an item has been moved. */
    onMoved?: (i: string | number) => void;
  }

  let { layout = $bindable([]), onMoved, ...rest }: IHandleGridProps = $props();
</script>

<GridLayout bind:layout {...rest}>
  {#each layout as entry (entry.i)}
    <GridItem i={entry.i} dragAllowFrom=".kdl-draggable-handle" onMoved={(i) => onMoved?.(i)}>
      <DragHandle />
      <span data-testid={`body-${entry.i}`}>body {entry.i}</span>
    </GridItem>
  {/each}
</GridLayout>
