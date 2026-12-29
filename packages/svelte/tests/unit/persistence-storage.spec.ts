/**
 * Unit tests for the layout storage helpers: createLayoutStorage, resolveStorage and withStorage.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TLayout } from 'keystone-dashboard-layout-core';
import { createLayoutStorage, resolveStorage, withStorage } from '../../src/persistence/layout-storage';
import type { ILayoutAccessor } from '../../src/persistence/layout-storage';
import { createDebouncer } from '../../src/persistence/debounce';
import { useLayoutPresets } from '../../src/persistence/layout-presets';

/** A `Storage` backed by a map, with switches to make it fail the way a full or blocked one does. */
function memoryStorage(initial: Record<string, string> = {}, failing = false): Storage {
  const items = new Map(Object.entries(initial));
  const guard = (): void => {
    if(failing) {
      throw new Error('storage is blocked');
    }
  };
  return {
    get length() { return items.size; },
    clear: () => items.clear(),
    getItem: (key: string) => { guard(); return items.get(key) ?? null; },
    key: (index: number) => [...items.keys()][index] ?? null,
    removeItem: (key: string) => { guard(); items.delete(key); },
    setItem: (key: string, value: string) => { guard(); items.set(key, value); },
  };
}

/** A layout holder the tests can read back. */
function holder(initial: TLayout): ILayoutAccessor & { current: TLayout } {
  const state = { current: initial };
  return {
    get current() { return state.current; },
    get: () => state.current,
    set: next => { state.current = next; },
  };
}

const sample = (): TLayout => [
  { i: 'a', x: 0, y: 0, w: 2, h: 2 },
  { i: 'b', x: 2, y: 0, w: 2, h: 1 },
];

afterEach(() => {
  // Restores the `localStorage` getter spy too, so a refusing getter never leaks into the next test.
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('resolveStorage and withStorage', () => {
  it('prefers the storage it is given', () => {
    const given = memoryStorage();
    expect(resolveStorage(given)).toBe(given);
  });

  it('falls back to localStorage', () => {
    expect(resolveStorage()).toBe(window.localStorage);
  });

  it('has no storage without a window', () => {
    vi.stubGlobal('window', undefined);
    expect(resolveStorage()).toBeNull();
  });

  it('has no storage when the browser refuses access to it', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(resolveStorage()).toBeNull();
  });

  it('gives the fallback when there is no storage', () => {
    vi.stubGlobal('window', undefined);
    expect(withStorage(undefined, () => 'result', 'fallback')).toBe('fallback');
  });

  it('gives the fallback when the action throws', () => {
    expect(withStorage(memoryStorage(), () => {
      throw new Error('full');
    }, 'fallback')).toBe('fallback');
  });

  it('gives the action result otherwise', () => {
    expect(withStorage(memoryStorage(), () => 'result', 'fallback')).toBe('result');
  });
});

describe('createLayoutStorage', () => {
  it('saves and loads a layout', () => {
    const storage = memoryStorage();
    const first = holder(sample());
    expect(createLayoutStorage('k', first, { storage }).save()).toBe(true);
    const second = holder([]);
    expect(createLayoutStorage('k', second, { storage }).load()).toBe(true);
    expect(second.current).toEqual(sample());
  });

  it('strips the internal moved flag when saving', () => {
    const storage = memoryStorage();
    createLayoutStorage('k', holder([{ i: 'a', x: 0, y: 0, w: 1, h: 1, moved: true }]), { storage }).save();
    expect(storage.getItem('k')).not.toContain('moved');
  });

  it('loads what another framework package saved: a plain JSON array', () => {
    const storage = memoryStorage({ k: JSON.stringify(sample()) });
    const target = holder([]);
    expect(createLayoutStorage('k', target, { storage }).load()).toBe(true);
    expect(target.current).toEqual(sample());
  });

  it.each([
    ['nothing stored', undefined],
    ['text that is not JSON', 'not json'],
    ['JSON that is not an array', '{"a":1}'],
    ['an array that is not a layout', '[{"i":"a"}]'],
    ['an empty string', ''],
  ])('keeps the layout when %s is stored', (_name, stored) => {
    const storage = memoryStorage(stored === undefined ? {} : { k: stored });
    const target = holder(sample());
    expect(createLayoutStorage('k', target, { storage }).load()).toBe(false);
    expect(target.current).toEqual(sample());
  });

  it('reports whether anything is stored, valid or not', () => {
    const storage = memoryStorage({ k: 'garbage' });
    const ops = createLayoutStorage('k', holder([]), { storage });
    expect(ops.hasSaved()).toBe(true);
    expect(createLayoutStorage('other', holder([]), { storage }).hasSaved()).toBe(false);
  });

  it('clears the stored layout and leaves the current one', () => {
    const storage = memoryStorage();
    const target = holder(sample());
    const ops = createLayoutStorage('k', target, { storage });
    ops.save();
    expect(ops.clear()).toBe(true);
    expect(ops.hasSaved()).toBe(false);
    expect(target.current).toEqual(sample());
  });

  it('never throws when the storage does: every method reports false', () => {
    const storage = memoryStorage({}, true);
    const ops = createLayoutStorage('k', holder(sample()), { storage });
    expect(ops.save()).toBe(false);
    expect(ops.load()).toBe(false);
    expect(ops.clear()).toBe(false);
    expect(ops.hasSaved()).toBe(false);
  });

  it('does nothing during server rendering', () => {
    vi.stubGlobal('window', undefined);
    const ops = createLayoutStorage('k', holder(sample()));
    expect(ops.save()).toBe(false);
    expect(ops.load()).toBe(false);
    expect(ops.clear()).toBe(false);
    expect(ops.hasSaved()).toBe(false);
  });

  it('uses localStorage by default', () => {
    window.localStorage.clear();
    const ops = createLayoutStorage('kdl-test', holder(sample()));
    ops.save();
    expect(window.localStorage.getItem('kdl-test')).not.toBeNull();
    window.localStorage.clear();
  });
});

describe('createDebouncer', () => {
  it('runs the action once, after the quiet period', () => {
    vi.useFakeTimers();
    const action = vi.fn();
    const debouncer = createDebouncer(action, 100);
    debouncer.schedule();
    debouncer.schedule();
    vi.advanceTimersByTime(99);
    expect(action).not.toHaveBeenCalled();
    debouncer.schedule();
    vi.advanceTimersByTime(99);
    expect(action).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(action).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1000);
    expect(action).toHaveBeenCalledTimes(1);
  });

  it('drops a pending run on cancel', () => {
    vi.useFakeTimers();
    const action = vi.fn();
    const debouncer = createDebouncer(action, 100);
    debouncer.schedule();
    debouncer.cancel();
    vi.advanceTimersByTime(500);
    expect(action).not.toHaveBeenCalled();
  });

  it('can be scheduled again after it ran', () => {
    vi.useFakeTimers();
    const action = vi.fn();
    const debouncer = createDebouncer(action, 10);
    debouncer.schedule();
    vi.advanceTimersByTime(10);
    debouncer.schedule();
    vi.advanceTimersByTime(10);
    expect(action).toHaveBeenCalledTimes(2);
  });

  it('cancel with nothing pending is harmless', () => {
    expect(() => createDebouncer(() => undefined, 10).cancel()).not.toThrow();
  });
});

describe('useLayoutPresets', () => {
  it('saves, lists, applies and deletes named presets', () => {
    const storage = memoryStorage();
    const target = holder(sample());
    const presets = useLayoutPresets('p', target, { storage });
    expect(presets.listPresets()).toEqual([]);
    expect(presets.savePreset('compact')).toBe(true);
    target.set([{ i: 'a', x: 5, y: 0, w: 1, h: 1 }]);
    presets.savePreset('detailed');
    expect(presets.listPresets()).toEqual(['compact', 'detailed']);
    expect(presets.hasPreset('compact')).toBe(true);
    expect(presets.loadPreset('compact')).toBe(true);
    expect(target.current).toEqual(sample());
    presets.deletePreset('compact');
    expect(presets.hasPreset('compact')).toBe(false);
    expect(presets.listPresets()).toEqual(['detailed']);
  });

  it('replaces a preset saved under the same name and keeps its place in the list', () => {
    const storage = memoryStorage();
    const target = holder(sample());
    const presets = useLayoutPresets('p', target, { storage });
    presets.savePreset('one');
    presets.savePreset('two');
    target.set([{ i: 'z', x: 0, y: 0, w: 1, h: 1 }]);
    presets.savePreset('one');
    expect(presets.listPresets()).toEqual(['one', 'two']);
    target.set([]);
    presets.loadPreset('one');
    expect(target.current).toEqual([{ i: 'z', x: 0, y: 0, w: 1, h: 1 }]);
  });

  it('reports an unknown preset and leaves the layout alone', () => {
    const onUnknownPreset = vi.fn();
    const target = holder(sample());
    const presets = useLayoutPresets('p', target, { storage: memoryStorage(), onUnknownPreset });
    expect(presets.loadPreset('missing')).toBe(false);
    expect(onUnknownPreset).toHaveBeenCalledWith('missing');
    expect(target.current).toEqual(sample());
  });

  it('works without an onUnknownPreset callback', () => {
    expect(useLayoutPresets('p', holder(sample()), { storage: memoryStorage() }).loadPreset('missing')).toBe(false);
  });

  it('reports a preset whose stored layout is not valid', () => {
    const onUnknownPreset = vi.fn();
    const storage = memoryStorage({ p: JSON.stringify({ broken: 'nope', empty: '' }) });
    const presets = useLayoutPresets('p', holder(sample()), { storage, onUnknownPreset });
    expect(presets.loadPreset('broken')).toBe(false);
    expect(presets.loadPreset('empty')).toBe(false);
    expect(onUnknownPreset).toHaveBeenCalledTimes(2);
  });

  it.each([['text that is not JSON', 'nope'], ['an array', '[1]'], ['null', 'null'], ['a number', '5'], ['a string', '"ab"'], ['a boolean', 'true']])('treats %s stored under the key as no presets', (_name, stored) => {
    const presets = useLayoutPresets('p', holder(sample()), { storage: memoryStorage({ p: stored }) });
    expect(presets.listPresets()).toEqual([]);
    expect(presets.hasPreset('x')).toBe(false);
  });

  it('does not mistake an inherited property for a preset', () => {
    const presets = useLayoutPresets('p', holder(sample()), { storage: memoryStorage() });
    expect(presets.hasPreset('toString')).toBe(false);
    expect(presets.loadPreset('constructor')).toBe(false);
  });

  it('deleting a preset that does not exist writes nothing', () => {
    const storage = memoryStorage();
    const setItem = vi.spyOn(storage, 'setItem');
    useLayoutPresets('p', holder(sample()), { storage }).deletePreset('missing');
    expect(setItem).not.toHaveBeenCalled();
  });

  it('keeps presets of different keys apart', () => {
    const storage = memoryStorage();
    useLayoutPresets('one', holder(sample()), { storage }).savePreset('x');
    expect(useLayoutPresets('two', holder(sample()), { storage }).listPresets()).toEqual([]);
  });

  it('never throws when the storage does', () => {
    const presets = useLayoutPresets('p', holder(sample()), { storage: memoryStorage({}, true) });
    expect(presets.savePreset('x')).toBe(false);
    expect(presets.loadPreset('x')).toBe(false);
    expect(presets.listPresets()).toEqual([]);
    expect(() => presets.deletePreset('x')).not.toThrow();
  });

  it('does nothing during server rendering', () => {
    vi.stubGlobal('window', undefined);
    const presets = useLayoutPresets('p', holder(sample()));
    expect(presets.savePreset('x')).toBe(false);
    expect(presets.listPresets()).toEqual([]);
  });
});
