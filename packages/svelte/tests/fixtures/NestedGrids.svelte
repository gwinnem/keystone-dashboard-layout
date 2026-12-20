<script lang="ts">
  /** Test harness: a grid inside a grid item of another grid, each with a probe that captures its own context. */
  import { GridItem, GridLayout } from '../../src/index';
  import type { IGridContext } from '../../src/index';
  import ContextProbe from './ContextProbe.svelte';

  let { outerProbe, innerProbe }: { outerProbe: (context: IGridContext) => void; innerProbe: (context: IGridContext) => void } = $props();

  const outer = [{ i: 'o', x: 0, y: 0, w: 4, h: 2 }];
  const inner = [{ i: 'n', x: 0, y: 0, w: 2, h: 1 }];
</script>

<GridLayout layout={outer}>
  <ContextProbe probe={outerProbe} />
  <GridItem i="o">
    <GridLayout layout={inner}>
      <ContextProbe probe={innerProbe} />
      <GridItem i="n">
        <span data-testid="inner-content">inner</span>
      </GridItem>
    </GridLayout>
  </GridItem>
</GridLayout>
