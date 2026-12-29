import { describe, expect, it } from 'vitest';
import { deserializeLayout, serializeLayout } from 'keystone-dashboard-layout-core';
import type { TLayout } from 'keystone-dashboard-layout-core';
import { createLayoutStorage } from '../../src/persistence/layout-storage';
import type { ILayoutAccessor } from '../../src/persistence/layout-storage';

/**
 * A layout saved by another framework package loads in Svelte, and the reverse (the acceptance criterion of the persistence epic).
 *
 * The Vue, React and Angular packages persist a layout with the `serializeLayout` and `deserializeLayout` of the shared core package,
 * and so does this one, so the text one of them writes is the text another reads. These tests play the other package: they write and
 * read the stored text with the core functions directly, which is all that a foreign package does, and check the Svelte helper
 * against it in both directions.
 */

/** A `Storage` backed by a map. */
function memoryStorage(initial: Record<string, string> = {}): Storage {
  const items = new Map(Object.entries(initial));
  return {
    get length() { return items.size; },
    clear: () => items.clear(),
    getItem: (key: string) => items.get(key) ?? null,
    key: (index: number) => [...items.keys()][index] ?? null,
    removeItem: (key: string) => { items.delete(key); },
    setItem: (key: string, value: string) => { items.set(key, value); },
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

/** A layout that uses most of what an item can carry, as the other frameworks' examples do. */
const rich = (): TLayout => [
  { i: 'a', x: 0, y: 0, w: 4, h: 2, minW: 2, maxW: 6, minH: 1, maxH: 4 },
  { i: 'b', x: 4, y: 0, w: 4, h: 2, isStatic: true },
  { i: 'c', x: 8, y: 0, w: 2, h: 3, isDraggable: false, isResizable: false },
  { i: 7, x: 0, y: 2, w: 12, h: 1 },
];

describe('a layout saved by another framework package', () => {
  it('loads in Svelte exactly as the core reads it', () => {
    const storage = memoryStorage({ dashboard: serializeLayout(rich()) });
    const target = holder([]);
    expect(createLayoutStorage('dashboard', target, { storage }).load()).toBe(true);
    expect(target.current).toEqual(deserializeLayout(serializeLayout(rich())));
  });

  it('keeps every item, its id (text or number) and its limits', () => {
    const storage = memoryStorage({ dashboard: serializeLayout(rich()) });
    const target = holder([]);
    createLayoutStorage('dashboard', target, { storage }).load();
    expect(target.current.map(entry => entry.i)).toEqual(['a', 'b', 'c', 7]);
    expect(target.current[0]).toMatchObject({ minW: 2, maxW: 6, minH: 1, maxH: 4 });
    expect(target.current[1]).toMatchObject({ isStatic: true });
    expect(target.current[2]).toMatchObject({ isDraggable: false, isResizable: false });
  });

  it('replaces the layout that was there', () => {
    const storage = memoryStorage({ dashboard: serializeLayout([{ i: 'only', x: 1, y: 1, w: 1, h: 1 }]) });
    const target = holder(rich());
    createLayoutStorage('dashboard', target, { storage }).load();
    expect(target.current.map(entry => entry.i)).toEqual(['only']);
  });
});

describe('a layout saved by Svelte', () => {
  it('is the text the core writes, so any other framework package reads it', () => {
    const storage = memoryStorage();
    createLayoutStorage('dashboard', holder(rich()), { storage }).save();
    expect(storage.getItem('dashboard')).toBe(serializeLayout(rich()));
  });

  it('reads back in another package as the same layout', () => {
    const storage = memoryStorage();
    createLayoutStorage('dashboard', holder(rich()), { storage }).save();
    expect(deserializeLayout(storage.getItem('dashboard'))).toEqual(deserializeLayout(serializeLayout(rich())));
  });

  it('leaves out the internal moved flag', () => {
    const storage = memoryStorage();
    const moved: TLayout = [{ i: 'a', x: 0, y: 0, w: 2, h: 2, moved: true }];
    createLayoutStorage('dashboard', holder(moved), { storage }).save();
    const written = JSON.parse(storage.getItem('dashboard') as string) as Record<string, unknown>[];
    expect(written).toHaveLength(1);
    expect('moved' in written[0]).toBe(false);
  });
});

describe('a round trip between two holders', () => {
  it('moves a layout from one to the other, as one framework saving and another loading', () => {
    const storage = memoryStorage();
    createLayoutStorage('shared', holder(rich()), { storage }).save();
    const receiver = holder([]);
    expect(createLayoutStorage('shared', receiver, { storage }).load()).toBe(true);
    expect(receiver.current).toEqual(deserializeLayout(serializeLayout(rich())));
  });

  it('does not load text that is not a layout, whichever package wrote it', () => {
    const receiver = holder(rich());
    expect(createLayoutStorage('shared', receiver, { storage: memoryStorage({ shared: 'not json' }) }).load()).toBe(false);
    expect(createLayoutStorage('shared', receiver, { storage: memoryStorage({ shared: '{"i":"a"}' }) }).load()).toBe(false);
    expect(receiver.current).toEqual(rich());
  });
});
