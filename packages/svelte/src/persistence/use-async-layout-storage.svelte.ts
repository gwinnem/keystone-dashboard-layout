import { createAsyncLayoutPersistence } from 'keystone-dashboard-layout-core';
import type { IAsyncLayoutStorage } from 'keystone-dashboard-layout-core';
import type { ILayoutAccessor } from './layout-storage';
import { createDebouncer } from './debounce';

/** Options for {@link useAsyncLayoutStorage}. */
export interface IUseAsyncLayoutStorageOptions {
  /** Start loading as soon as the helper is created. Default `true`. The grid keeps its own layout until the stored one arrives. */
  autoLoad?: boolean;
  /**
   * Save after every change of the layout, once it has been quiet for `debounceMs`. Default `false`. The layout `load()` puts in
   * place is not saved straight back. Needs the helper to be called while a component initialises, because it sets up an effect.
   */
  autoSave?: boolean;
  /** The quiet period for `autoSave`, in milliseconds. Default `500`. */
  debounceMs?: number;
  /** Called with whatever the store threw, as well as it being available as `error`. */
  onError?: (error: unknown) => void;
}

/** What {@link useAsyncLayoutStorage} offers. Nothing here rejects. */
export interface IUseAsyncLayoutStorage {
  /** Writes the current layout. Resolves `true` when stored, `false` when the store failed. Writes are applied in call order. */
  save: () => Promise<boolean>;
  /** Reads the stored layout and, when it is a valid one, replaces the current layout with it. Resolves `false` otherwise. */
  load: () => Promise<boolean>;
  /** Removes the stored layout. The current layout is not touched. Resolves `true` on success. */
  clear: () => Promise<boolean>;
  /** Whether anything is stored (not whether it is valid; use `load()` for that). `false` when the store failed. */
  hasSaved: () => Promise<boolean>;
  /** `true` while a `load()` is running. Reactive. */
  readonly isLoading: boolean;
  /** `true` while a `save()` is running, including ones queued behind another. Reactive. */
  readonly isSaving: boolean;
  /** The latest failure from the store, or `null`. Cleared when the next operation succeeds. Reactive. */
  readonly error: unknown;
}

/**
 * Keeps a layout in anything that answers with a promise (a REST API, IndexedDB, a cloud document): the Svelte counterpart of the
 * Vue package's `useAsyncLayoutStorage`. Pass an `IAsyncLayoutStorage`: `createHttpStorage`, `createIndexedDbStorage` and
 * `createMemoryAsyncStorage` come with the package, or implement its three methods yourself.
 *
 * A failing store never rejects: the failure is recorded in `error`, passed to `onError`, and the method resolves `false`. Writes
 * are queued, so a slow earlier `save()` cannot overwrite a later one.
 *
 * @param key Key to read and write under.
 * @param layout How to read and replace the layout.
 * @param storage The store.
 * @param options See {@link IUseAsyncLayoutStorageOptions}.
 */
export function useAsyncLayoutStorage(
  key: string,
  layout: ILayoutAccessor,
  storage: IAsyncLayoutStorage,
  options: IUseAsyncLayoutStorageOptions = {},
): IUseAsyncLayoutStorage {
  const { autoLoad = true, autoSave = false, debounceMs = 500, onError } = options;

  let isLoading = $state(false);
  let isSaving = $state(false);
  let error = $state<unknown>(null);

  const persistence = createAsyncLayoutPersistence(storage, key, failure => {
    error = failure;
    onError?.(failure);
  });

  /** A count, not a flag: saves queue up, and `isSaving` stays true until the last of them is done. */
  let pendingSaves = 0;
  /** Set by `load()`: the change it makes to the layout is not an edit, so the next run of the auto-save effect must not save it. */
  let skipNext = false;

  const save = async (): Promise<boolean> => {
    pendingSaves += 1;
    isSaving = true;
    try {
      const saved = await persistence.save(layout.get());
      if(saved) {
        error = null;
      }
      return saved;
    } finally {
      pendingSaves -= 1;
      isSaving = pendingSaves > 0;
    }
  };

  const load = async (): Promise<boolean> => {
    isLoading = true;
    try {
      const stored = await persistence.load();
      if(stored === null) {
        return false;
      }
      error = null;
      skipNext = true;
      layout.set(stored);
      return true;
    } finally {
      isLoading = false;
    }
  };

  const clear = async (): Promise<boolean> => {
    const cleared = await persistence.clear();
    if(cleared) {
      error = null;
    }
    return cleared;
  };

  if(autoLoad) {
    void load();
  }

  if(autoSave) {
    const debouncer = createDebouncer(() => {
      void save();
    }, debounceMs);
    /** The first run only reports the layout as it is; nothing has changed yet. */
    let first = true;
    $effect(() => {
      $state.snapshot(layout.get());
      if(first) {
        first = false;
        skipNext = false;
        return;
      }
      if(skipNext) {
        skipNext = false;
        return;
      }
      debouncer.schedule();
    });
    $effect(() => (): void => debouncer.cancel());
  }

  return {
    clear,
    get error(): unknown {
      return error;
    },
    hasSaved: (): Promise<boolean> => persistence.hasSaved(),
    get isLoading(): boolean {
      return isLoading;
    },
    get isSaving(): boolean {
      return isSaving;
    },
    load,
    save,
  };
}
