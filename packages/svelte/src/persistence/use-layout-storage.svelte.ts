import { serializeLayout } from 'keystone-dashboard-layout-core';
import type { TLayout } from 'keystone-dashboard-layout-core';
import type { ILayoutAccessor, ILayoutStorageOps, ILayoutStorageOptions } from './layout-storage';
import { createLayoutStorage } from './layout-storage';
import { createDebouncer } from './debounce';

/** Options for {@link useLayoutStorage}. */
export interface IUseLayoutStorageOptions extends ILayoutStorageOptions {
  /** Load the stored layout straight away, before this function returns. Default `true`. */
  autoLoad?: boolean;
  /**
   * Save after every change of the layout, once it has been quiet for `debounceMs`. Default `false`: a grid being dragged changes its
   * layout continuously, so saving on an explicit event (a button, the end of a gesture) is the safer default. Needs the helper to
   * be called while a component initialises, because it sets up an effect.
   */
  autoSave?: boolean;
  /** The quiet period for `autoSave`, in milliseconds. Default `500`. */
  debounceMs?: number;
}

/**
 * Keeps a layout in `localStorage` (or any `Storage`) and restores it, the Svelte counterpart of the Vue package's
 * `useLayoutStorage`. The layout stays the consumer's own `$state`; hand the helper a getter and a setter for it:
 *
 * ```svelte
 * let layout = $state(defaults);
 * const storage = useLayoutStorage('dashboard', { get: () => layout, set: next => (layout = next) });
 * ```
 *
 * A layout that was saved by the Vue, React or Angular package loads here too, and the reverse: they share one JSON shape.
 * Nothing touches `window` until it is needed, so the helper is safe during server rendering, where it does nothing.
 *
 * @param key Storage key to read and write under.
 * @param layout How to read and replace the layout.
 * @param options See {@link IUseLayoutStorageOptions}.
 */
export function useLayoutStorage(key: string, layout: ILayoutAccessor, options: IUseLayoutStorageOptions = {}): ILayoutStorageOps {
  const { autoLoad = true, autoSave = false, debounceMs = 500 } = options;
  const ops = createLayoutStorage(key, layout, options);

  /**
   * The layout as text, as it is written to the storage. Reading the snapshot reads the whole layout, so inside an effect a change
   * to any field of any item re-runs it.
   */
  const layoutText = (): string => serializeLayout($state.snapshot(layout.get()) as TLayout);

  /**
   * The text of the layout the storage is known to hold: what was last loaded from it or saved to it, and, until one of those
   * happened, the layout as the auto-save effect first saw it. The effect saves only a layout that differs from this, so a `load()`
   * (a replacement, not an edit) is never written back, however often the effect runs. `null` until known.
   */
  let persisted: string | null = null;

  const load = (): boolean => {
    const loaded = ops.load();
    if(loaded) {
      persisted = layoutText();
    }
    return loaded;
  };

  const save = (): boolean => {
    const saved = ops.save();
    if(saved) {
      persisted = layoutText();
    }
    return saved;
  };

  if(autoLoad) {
    load();
  }

  if(autoSave) {
    const debouncer = createDebouncer(save, debounceMs);
    $effect(() => {
      const current = layoutText();
      if(persisted === null) {
        // The first run only reports the layout as it is; nothing has changed yet.
        persisted = current;
        return;
      }
      if(current !== persisted) {
        debouncer.schedule();
      }
    });
    $effect(() => (): void => debouncer.cancel());
  }

  return { ...ops, load, save };
}
