/**
 * Unit tests for the useLayoutStorage and useAsyncLayoutStorage helpers.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { flushSync, tick } from 'svelte';
import { createMemoryAsyncStorage } from 'keystone-dashboard-layout-core';
import type { IAsyncLayoutStorage, TLayout } from 'keystone-dashboard-layout-core';
import type { ILayoutStorageOps, IUseAsyncLayoutStorage, IUseLayoutStorageOptions, IUseAsyncLayoutStorageOptions } from '../../src/index';
import StorageHarness from '../fixtures/StorageHarness.svelte';
import AsyncStorageHarness from '../fixtures/AsyncStorageHarness.svelte';

const one = (): TLayout => [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }];
const two = (): TLayout => [
  { i: 'a', x: 0, y: 0, w: 2, h: 2 },
  { i: 'b', x: 2, y: 0, w: 2, h: 2 },
];

interface ISyncApi {
  ops: ILayoutStorageOps;
  read: () => TLayout;
  edit: (layout: TLayout) => void;
}

/** Renders the sync harness over a fresh storage and returns its api. */
function mountSync(initial: TLayout, options: IUseLayoutStorageOptions = {}, stored?: string): { api: ISyncApi; storage: Storage; unmount: () => void } {
  const storage = window.localStorage;
  storage.clear();
  if(stored !== undefined) {
    storage.setItem('k', stored);
  }
  let api: ISyncApi | undefined;
  const { unmount } = render(StorageHarness, { props: { storageKey: 'k', initial, options: { storage, ...options }, onReady: (value: ISyncApi) => { api = value; } } });
  return { api: api as ISyncApi, storage, unmount };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  // The `setItem` spies below sit on the shared `Storage.prototype`; left in place, a later test's own `setItem` would be counted by
  // the spy an earlier test installed.
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  window.localStorage.clear();
});

describe('useLayoutStorage', () => {
  it('loads the stored layout when the helper is created', () => {
    const { api } = mountSync(one(), {}, JSON.stringify(two()));
    expect(api.read()).toEqual(two());
  });

  it('keeps the layout when nothing usable is stored', () => {
    const { api } = mountSync(one(), {}, 'garbage');
    expect(api.read()).toEqual(one());
  });

  it('does not load by itself with autoLoad off, but loads on request', () => {
    const { api } = mountSync(one(), { autoLoad: false }, JSON.stringify(two()));
    expect(api.read()).toEqual(one());
    expect(api.ops.load()).toBe(true);
    expect(api.read()).toEqual(two());
  });

  it('saves on request', () => {
    const { api, storage } = mountSync(one());
    expect(api.ops.save()).toBe(true);
    expect(JSON.parse(storage.getItem('k') as string)).toEqual(one());
    expect(api.ops.hasSaved()).toBe(true);
    expect(api.ops.clear()).toBe(true);
    expect(api.ops.hasSaved()).toBe(false);
  });

  it('does not save by itself by default', async () => {
    const { api, storage } = mountSync(one());
    api.edit(two());
    await tick();
    vi.advanceTimersByTime(5000);
    expect(storage.getItem('k')).toBeNull();
  });

  it('saves once, after the quiet period, when autoSave is on', async () => {
    const { api, storage } = mountSync(one(), { autoSave: true, debounceMs: 200 });
    await tick();
    expect(storage.getItem('k')).toBeNull();
    api.edit(two());
    await tick();
    api.edit([...two(), { i: 'c', x: 4, y: 0, w: 1, h: 1 }]);
    await tick();
    vi.advanceTimersByTime(199);
    expect(storage.getItem('k')).toBeNull();
    vi.advanceTimersByTime(1);
    expect(JSON.parse(storage.getItem('k') as string)).toHaveLength(3);
  });

  it('uses 500 ms as the default quiet period', async () => {
    const { api, storage } = mountSync(one(), { autoSave: true });
    await tick();
    api.edit(two());
    await tick();
    vi.advanceTimersByTime(499);
    expect(storage.getItem('k')).toBeNull();
    vi.advanceTimersByTime(1);
    expect(storage.getItem('k')).not.toBeNull();
  });

  it('does not save back what an auto-load put in place', async () => {
    const { storage } = mountSync(one(), { autoSave: true, debounceMs: 10 }, JSON.stringify(two()));
    const setItem = vi.spyOn(Object.getPrototypeOf(storage) as Storage, 'setItem');
    await tick();
    vi.advanceTimersByTime(1000);
    expect(setItem).not.toHaveBeenCalled();
  });

  it('does not save back what a later load put in place, but saves the next real edit', async () => {
    const { api, storage } = mountSync(one(), { autoSave: true, debounceMs: 10 });
    await tick();
    storage.setItem('k', JSON.stringify(two()));
    expect(api.ops.load()).toBe(true);
    flushSync();
    await tick();
    const setItem = vi.spyOn(Object.getPrototypeOf(storage) as Storage, 'setItem');
    vi.advanceTimersByTime(1000);
    expect(setItem).not.toHaveBeenCalled();
    api.edit(one());
    await tick();
    vi.advanceTimersByTime(10);
    expect(setItem).toHaveBeenCalledTimes(1);
  });

  it('drops a pending auto-save when the component is destroyed', async () => {
    const { api, storage, unmount } = mountSync(one(), { autoSave: true, debounceMs: 100 });
    await tick();
    api.edit(two());
    await tick();
    unmount();
    vi.advanceTimersByTime(1000);
    expect(storage.getItem('k')).toBeNull();
  });

  it('is safe to call without a window', () => {
    vi.stubGlobal('window', undefined);
    const state = { value: one() };
    // Called outside a component and without autoSave, which is all server rendering does.
    return import('../../src/index').then(({ useLayoutStorage }) => {
      const ops = useLayoutStorage('k', { get: () => state.value, set: next => (state.value = next) });
      expect(ops.load()).toBe(false);
      expect(ops.save()).toBe(false);
      expect(state.value).toEqual(one());
      vi.unstubAllGlobals();
    });
  });
});

interface IAsyncApi {
  ops: IUseAsyncLayoutStorage;
  read: () => TLayout;
  edit: (layout: TLayout) => void;
}

/** Renders the async harness; `store` defaults to an in-memory one holding `stored` under `k`. */
function mountAsync(
  initial: TLayout,
  options: IUseAsyncLayoutStorageOptions = {},
  store: IAsyncLayoutStorage = createMemoryAsyncStorage(),
): { api: IAsyncApi; store: IAsyncLayoutStorage; container: HTMLElement; unmount: () => void } {
  let api: IAsyncApi | undefined;
  const { container, unmount } = render(AsyncStorageHarness, { props: { storageKey: 'k', initial, store, options, onReady: (value: IAsyncApi) => { api = value; } } });
  return { api: api as IAsyncApi, store, container, unmount };
}

const flag = (container: HTMLElement, id: string): string => container.querySelector(`[data-testid="${id}"]`)?.textContent ?? '';

describe('useAsyncLayoutStorage', () => {
  it('loads the stored layout on creation and reports isLoading while it does', async () => {
    const store = createMemoryAsyncStorage({ k: JSON.stringify(two()) });
    const { api, container } = mountAsync(one(), {}, store);
    expect(flag(container, 'loading')).toBe('true');
    await vi.advanceTimersByTimeAsync(0);
    await tick();
    expect(api.read()).toEqual(two());
    expect(flag(container, 'loading')).toBe('false');
  });

  it('keeps the layout when nothing is stored', async () => {
    const { api } = mountAsync(one());
    await vi.advanceTimersByTimeAsync(0);
    expect(api.read()).toEqual(one());
  });

  it('does not load by itself with autoLoad off', async () => {
    const store = createMemoryAsyncStorage({ k: JSON.stringify(two()) });
    const { api } = mountAsync(one(), { autoLoad: false }, store);
    await vi.advanceTimersByTimeAsync(0);
    expect(api.read()).toEqual(one());
    expect(await api.ops.load()).toBe(true);
    expect(api.read()).toEqual(two());
  });

  it('saves, reports isSaving, and clears', async () => {
    const { api, store, container } = mountAsync(one(), { autoLoad: false });
    const saving = api.ops.save();
    await tick();
    expect(flag(container, 'saving')).toBe('true');
    expect(await saving).toBe(true);
    await tick();
    expect(flag(container, 'saving')).toBe('false');
    expect(JSON.parse((await store.getItem('k')) as string)).toEqual(one());
    expect(await api.ops.hasSaved()).toBe(true);
    expect(await api.ops.clear()).toBe(true);
    expect(await api.ops.hasSaved()).toBe(false);
  });

  it('keeps isSaving true until the last of several queued saves is done', async () => {
    const { api, container } = mountAsync(one(), { autoLoad: false });
    const first = api.ops.save();
    const second = api.ops.save();
    await first;
    await tick();
    expect(flag(container, 'saving')).toBe('true');
    await second;
    await tick();
    expect(flag(container, 'saving')).toBe('false');
  });

  it('records a failing store in error and onError, and resolves false instead of rejecting', async () => {
    const failure = new Error('offline');
    const broken: IAsyncLayoutStorage = {
      getItem: () => Promise.reject(failure),
      removeItem: () => Promise.reject(failure),
      setItem: () => Promise.reject(failure),
    };
    const onError = vi.fn();
    const { api, container } = mountAsync(one(), { autoLoad: false, onError }, broken);
    expect(await api.ops.save()).toBe(false);
    await tick();
    expect(flag(container, 'error')).toBe('failed');
    expect(api.ops.error).toBe(failure);
    expect(onError).toHaveBeenCalledWith(failure);
    expect(await api.ops.load()).toBe(false);
    expect(await api.ops.clear()).toBe(false);
    expect(await api.ops.hasSaved()).toBe(false);
  });

  it('clears the error when the next operation succeeds', async () => {
    let failing = true;
    const memory = createMemoryAsyncStorage();
    const flaky: IAsyncLayoutStorage = {
      getItem: key => memory.getItem(key),
      removeItem: key => (failing ? Promise.reject(new Error('x')) : memory.removeItem(key)),
      setItem: (key, value) => (failing ? Promise.reject(new Error('x')) : memory.setItem(key, value)),
    };
    const { api } = mountAsync(one(), { autoLoad: false }, flaky);
    await api.ops.save();
    expect(api.ops.error).not.toBeNull();
    failing = false;
    await api.ops.save();
    expect(api.ops.error).toBeNull();
    failing = true;
    await api.ops.clear();
    expect(api.ops.error).not.toBeNull();
    failing = false;
    await api.ops.clear();
    expect(api.ops.error).toBeNull();
  });

  it('clears the error when a load finds a layout', async () => {
    let failing = true;
    const memory = createMemoryAsyncStorage({ k: JSON.stringify(two()) });
    const flaky: IAsyncLayoutStorage = {
      getItem: key => (failing ? Promise.reject(new Error('x')) : memory.getItem(key)),
      removeItem: key => memory.removeItem(key),
      setItem: (key, value) => memory.setItem(key, value),
    };
    const { api } = mountAsync(one(), { autoLoad: false }, flaky);
    await api.ops.load();
    expect(api.ops.error).not.toBeNull();
    failing = false;
    await api.ops.load();
    expect(api.ops.error).toBeNull();
  });

  it('saves after the quiet period when autoSave is on, but not what a load put in place', async () => {
    const store = createMemoryAsyncStorage({ k: JSON.stringify(two()) });
    const setItem = vi.spyOn(store, 'setItem');
    const { api } = mountAsync(one(), { autoSave: true, debounceMs: 100 }, store);
    await vi.advanceTimersByTimeAsync(0);
    await tick();
    await vi.advanceTimersByTimeAsync(1000);
    expect(setItem).not.toHaveBeenCalled();
    api.edit(one());
    await tick();
    await vi.advanceTimersByTimeAsync(99);
    expect(setItem).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(setItem).toHaveBeenCalledTimes(1);
  });

  it('uses 500 ms as the default quiet period', async () => {
    const store = createMemoryAsyncStorage();
    const setItem = vi.spyOn(store, 'setItem');
    const { api } = mountAsync(one(), { autoSave: true, autoLoad: false }, store);
    await tick();
    api.edit(two());
    await tick();
    await vi.advanceTimersByTimeAsync(499);
    expect(setItem).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(setItem).toHaveBeenCalledTimes(1);
  });

  it('drops a pending auto-save when the component is destroyed', async () => {
    const store = createMemoryAsyncStorage();
    const setItem = vi.spyOn(store, 'setItem');
    const { api, unmount } = mountAsync(one(), { autoSave: true, autoLoad: false, debounceMs: 100 }, store);
    await tick();
    api.edit(two());
    await tick();
    unmount();
    await vi.advanceTimersByTimeAsync(1000);
    expect(setItem).not.toHaveBeenCalled();
  });
});
