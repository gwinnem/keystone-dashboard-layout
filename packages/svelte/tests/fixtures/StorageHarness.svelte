<script lang="ts">
  /**
   * Test harness for `useLayoutStorage`: owns the layout as `$state`, calls the helper while the component initialises (which the
   * auto-save effect needs), and hands the helper and a way to change the layout to the test through `onReady`.
   */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { useLayoutStorage } from '../../src/index';
  import type { ILayoutStorageOps, IUseLayoutStorageOptions } from '../../src/index';

  interface IStorageHarnessProps {
    storageKey: string;
    initial: TLayout;
    options?: IUseLayoutStorageOptions;
    onReady: (api: { ops: ILayoutStorageOps; read: () => TLayout; edit: (layout: TLayout) => void }) => void;
  }

  let { storageKey, initial, options = {}, onReady }: IStorageHarnessProps = $props();

  // svelte-ignore state_referenced_locally
  let layout = $state(initial);
  // svelte-ignore state_referenced_locally
  const ops = useLayoutStorage(storageKey, { get: () => layout, set: next => (layout = next) }, options);

  // svelte-ignore state_referenced_locally
  onReady({
    ops,
    read: () => $state.snapshot(layout) as TLayout,
    edit: next => {
      layout = next;
    },
  });
</script>

<p data-testid="count">{layout.length}</p>
