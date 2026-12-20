<script lang="ts">
  /** Test harness: a `GridItem` whose id has no entry in the grid's layout. */
  import { GridItem, GridLayout } from '../../src/index';

  const layout = [{ i: 'real', x: 0, y: 0, w: 2, h: 2 }];
</script>

<GridLayout {layout}>
  <GridItem i="ghost" />
</GridLayout>
