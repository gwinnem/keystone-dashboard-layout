<script lang="ts">
  /** Fixture helper: exposes the grid context as `window.__kdl`, so an e2e test can drive `moveItem`/`resizeItem` directly. */
  import { useGridContext } from '../src/index';

  const context = useGridContext();

  (window as unknown as { __kdl: { moveItem: typeof context.moveItem; resizeItem: typeof context.resizeItem } }).__kdl = {
    moveItem: context.moveItem,
    resizeItem: context.resizeItem,
  };
</script>
