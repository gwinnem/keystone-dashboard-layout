<script lang="ts">
  /** Test harness: hands the enclosing grid's context to a callback, so a test can call `moveItem`/`resizeItem` directly. */
  import { untrack } from 'svelte';
  import { useGridContext } from '../../src/index';
  import type { IGridContext } from '../../src/index';

  let { probe }: { probe: (context: IGridContext) => void } = $props();

  const context = useGridContext();
  // Called once, with the callback the harness was created with.
  untrack(() => probe(context));
</script>
