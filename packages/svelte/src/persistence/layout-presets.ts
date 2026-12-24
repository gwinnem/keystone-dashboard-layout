import { deserializeLayout, serializeLayout } from 'keystone-dashboard-layout-core';
import type { ILayoutAccessor, ILayoutStorageOptions } from './layout-storage';
import { withStorage } from './layout-storage';

/** Options for {@link useLayoutPresets}. */
export interface IUseLayoutPresetsOptions extends ILayoutStorageOptions {
  /** Called with the name when `loadPreset` is asked for a preset that does not exist or is not a valid layout. */
  onUnknownPreset?: (name: string) => void;
}

/** What {@link useLayoutPresets} offers. */
export interface ILayoutPresets {
  /** Saves the current layout under `name`, replacing a preset of that name. Returns whether it was written. */
  savePreset: (name: string) => boolean;
  /**
   * Applies the preset saved under `name`. Returns `false`, leaving the layout alone and calling `onUnknownPreset`, when there is
   * no such preset or what is stored is not a valid layout.
   */
  loadPreset: (name: string) => boolean;
  /** Removes a preset. Removing one that does not exist does nothing. */
  deletePreset: (name: string) => void;
  /** The names of every saved preset, in the order they were first saved. */
  listPresets: () => string[];
  /** Whether a preset exists under `name`. */
  hasPreset: (name: string) => boolean;
}

/** Reads every preset of a key: an object of name to serialized layout. Anything else stored there counts as no presets. */
function readPresets(storage: Storage | undefined, key: string): Record<string, string> {
  return withStorage(
    storage,
    target => {
      // A key that is not stored reads as the text `null`, which parses to `null` and so counts as no presets.
      const parsed: unknown = JSON.parse(String(target.getItem(key)));
      return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? (parsed as Record<string, string>) : {};
    },
    {},
  );
}

/**
 * Named layout presets: several arrangements of the same items to switch between (a "compact" and a "detailed" view of one
 * dashboard). All presets of a key live together as one `{ name: serializedLayout }` object under that single storage key.
 * SSR-safe: without a storage every method does nothing and reports `false` or an empty list.
 *
 * @param key Storage key the presets are grouped under; use a different one for each grid on a page.
 * @param layout How to read and replace the layout.
 * @param options See {@link IUseLayoutPresetsOptions}.
 */
export function useLayoutPresets(key: string, layout: ILayoutAccessor, options: IUseLayoutPresetsOptions = {}): ILayoutPresets {
  const { storage, onUnknownPreset } = options;

  const write = (presets: Record<string, string>): boolean =>
    withStorage(storage, target => {
      target.setItem(key, JSON.stringify(presets));
      return true;
    }, false);

  return {
    savePreset: name => write({ ...readPresets(storage, key), [name]: serializeLayout(layout.get()) }),
    loadPreset: (name): boolean => {
      const presets = readPresets(storage, key);
      const parsed = deserializeLayout(Object.hasOwn(presets, name) ? presets[name] : null);
      if(parsed === null) {
        onUnknownPreset?.(name);
        return false;
      }
      layout.set(parsed);
      return true;
    },
    deletePreset: (name): void => {
      const presets = readPresets(storage, key);
      if(Object.hasOwn(presets, name)) {
        delete presets[name];
        write(presets);
      }
    },
    listPresets: () => Object.keys(readPresets(storage, key)),
    hasPreset: name => Object.hasOwn(readPresets(storage, key), name),
  };
}
