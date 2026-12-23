<script lang="ts">
  /** Test harness for `useAsyncLayoutStorage`: same idea as `StorageHarness`, and it shows the reactive flags on the page. */
  import type { IAsyncLayoutStorage, TLayout } from 'keystone-dashboard-layout-core';
  import { useAsyncLayoutStorage } from '../../src/index';
  import type { IUseAsyncLayoutStorage, IUseAsyncLayoutStorageOptions } from '../../src/index';

  interface IAsyncHarnessProps {
    storageKey: string;
    initial: TLayout;
    store: IAsyncLayoutStorage;
    options?: IUseAsyncLayoutStorageOptions;
    onReady: (api: { ops: IUseAsyncLayoutStorage; read: () => TLayout; edit: (layout: TLayout) => void }) => void;
  }

  let { storageKey, initial, store, options = {}, onReady }: IAsyncHarnessProps = $props();

  // svelte-ignore state_referenced_locally
  let layout = $state(initial);
  // svelte-ignore state_referenced_locally
  const ops = useAsyncLayoutStorage(storageKey, { get: () => layout, set: next => (layout = next) }, store, options);

  // svelte-ignore state_referenced_locally
  onReady({
    ops,
    read: () => $state.snapshot(layout) as TLayout,
    edit: next => {
      layout = next;
    },
  });
</script>

<p data-testid="loading">{ops.isLoading}</p>
<p data-testid="saving">{ops.isSaving}</p>
<p data-testid="error">{ops.error === null ? 'none' : 'failed'}</p>
