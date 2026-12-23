import { deserializeLayout, serializeLayout } from 'keystone-dashboard-layout-core';
import type { TLayout } from 'keystone-dashboard-layout-core';

/**
 * How a storage helper reads and replaces the layout it persists. A pair of functions rather than a rune, so the helpers work with
 * any layout holder: a `$state` variable (`{ get: () => layout, set: next => (layout = next) }`), a store, a plain object.
 */
export interface ILayoutAccessor {
  /** The current layout. */
  get: () => TLayout;
  /** Replaces the layout. */
  set: (layout: TLayout) => void;
}

/** Options shared by the synchronous storage helpers. */
export interface ILayoutStorageOptions {
  /**
   * Where to persist. Defaults to `window.localStorage`. Anything that satisfies the standard `Storage` interface works:
   * `sessionStorage`, a custom implementation, a test double.
   */
  storage?: Storage;
}

/** What a synchronous storage helper offers. None of the methods throws: a missing or failing storage is reported through the result. */
export interface ILayoutStorageOps {
  /** Writes the current layout (without the internal `moved` flag). Returns whether it was written. */
  save: () => boolean;
  /**
   * Reads the stored layout and, when it is a valid one, replaces the current layout with it and returns `true`. Returns `false`,
   * leaving the layout alone, when nothing is stored, the stored text is not JSON, or it is not a valid layout.
   */
  load: () => boolean;
  /** Removes the stored layout. The current layout is not touched. Returns whether the storage could be written to. */
  clear: () => boolean;
  /** Whether anything at all is stored under the key; use `load()` to find out whether it is valid. */
  hasSaved: () => boolean;
}

/**
 * The storage to use: the one passed in, else `window.localStorage`, else `null` (during server rendering, or when the browser
 * refuses access to it, which some privacy settings do by throwing).
 */
export function resolveStorage(storage?: Storage): Storage | null {
  if(storage) {
    return storage;
  }
  if(typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Runs an action against the storage. Gives `fallback` when there is no storage, or when the storage throws (it is full,
 * disabled or blocked).
 */
export function withStorage<T>(storage: Storage | undefined, action: (target: Storage) => T, fallback: T): T {
  const target = resolveStorage(storage);
  if(target === null) {
    return fallback;
  }
  try {
    return action(target);
  } catch {
    return fallback;
  }
}

/**
 * Persists a layout to a `Storage` and restores it later. SSR-safe: nothing touches `window` until a method is called, and without
 * a storage every method does nothing and reports `false`.
 *
 * @param key Storage key to read and write under.
 * @param layout How to read and replace the layout.
 * @param options See {@link ILayoutStorageOptions}.
 */
export function createLayoutStorage(key: string, layout: ILayoutAccessor, options: ILayoutStorageOptions = {}): ILayoutStorageOps {
  return {
    save: () =>
      withStorage(options.storage, target => {
        target.setItem(key, serializeLayout(layout.get() as TLayout));
        return true;
      }, false),
    load: () =>
      withStorage(options.storage, target => {
        const parsed = deserializeLayout(target.getItem(key));
        if(parsed === null) {
          return false;
        }
        layout.set(parsed);
        return true;
      }, false),
    clear: () =>
      withStorage(options.storage, target => {
        target.removeItem(key);
        return true;
      }, false),
    hasSaved: () => withStorage(options.storage, target => target.getItem(key) !== null, false),
  };
}
