/**
 * Unit tests for the imperative GridLayout API methods.
 */
import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { ECompactType } from 'keystone-dashboard-layout-core';
import type { TLayout } from 'keystone-dashboard-layout-core';
import type { IGridLayoutApi } from '../../src/index';
import MethodGrid from '../fixtures/MethodGrid.svelte';

const scattered = (): TLayout => [
  { i: 'a', x: 0, y: 0, w: 2, h: 2 },
  { i: 'b', x: 2, y: 0, w: 2, h: 1 },
];

/** Renders the harness and returns the bound instance, every layout written back, and the unmount function. */
async function setup(props: Record<string, unknown> = {}): Promise<{ api: IGridLayoutApi; changes: TLayout[]; unmount: () => void; container: HTMLElement }> {
  let api: IGridLayoutApi | undefined;
  const changes: TLayout[] = [];
  const { unmount, container } = render(MethodGrid, {
    props: { initial: scattered(), onChange: (layout: TLayout) => changes.push(layout), onReady: (grid: IGridLayoutApi) => { api = grid; }, ...props },
  });
  await tick();
  return { api: api as IGridLayoutApi, changes, unmount, container };
}

describe('GridLayout methods: shape', () => {
  it('exposes the Vue method names on the bound instance', async () => {
    const { api } = await setup();
    expect(typeof api.compactNow).toBe('function');
    expect(typeof api.rearrange).toBe('function');
    expect(typeof api.duplicateItem).toBe('function');
  });
});

describe('GridLayout methods: compactNow', () => {
  it('closes a gap that automatic compaction left open and returns the new layout', async () => {
    const onLayoutUpdated = vi.fn();
    const { api, changes } = await setup({
      initial: [{ i: 'a', x: 0, y: 5, w: 2, h: 2 }],
      compactType: ECompactType.NONE,
      onLayoutUpdated,
    });
    expect(changes.at(-1)?.[0].y).toBe(5);
    const result = api.compactNow();
    await tick();
    expect(result[0].y).toBe(0);
    expect(changes.at(-1)?.[0].y).toBe(0);
    expect(onLayoutUpdated).toHaveBeenCalledTimes(1);
    expect(onLayoutUpdated).toHaveBeenCalledWith(result);
  });

  it('updates the bound value', async () => {
    const { api, changes } = await setup({ initial: [{ i: 'a', x: 0, y: 5, w: 2, h: 2 }], compactType: ECompactType.NONE });
    const before = changes.length;
    api.compactNow();
    await tick();
    expect(changes.length).toBeGreaterThan(before);
  });

  it('returns the unchanged placement for a layout that is already compact', async () => {
    const { api } = await setup();
    const result = api.compactNow();
    expect(result.map(item => ({ i: item.i, x: item.x, y: item.y }))).toEqual([{ i: 'a', x: 0, y: 0 }, { i: 'b', x: 2, y: 0 }]);
  });

  it('works on an empty layout', async () => {
    const { api } = await setup({ initial: [] });
    expect(api.compactNow()).toEqual([]);
  });

  it('is available as rearrange', async () => {
    const { api, changes } = await setup({ initial: [{ i: 'a', x: 0, y: 5, w: 2, h: 2 }], compactType: ECompactType.NONE });
    expect(api.rearrange()[0].y).toBe(0);
    await tick();
    expect(changes.at(-1)?.[0].y).toBe(0);
  });

  it('works without an onLayoutUpdated callback', async () => {
    const { api } = await setup();
    expect(() => api.compactNow()).not.toThrow();
  });
});

describe('GridLayout methods: duplicateItem', () => {
  it('adds a copy below the source, updates the bound value and returns the new id', async () => {
    const onLayoutUpdated = vi.fn();
    const { api, changes, container } = await setup({ onLayoutUpdated });
    expect(api.duplicateItem('a')).toBe('a-copy');
    await tick();
    const last = changes.at(-1) as TLayout;
    expect(last.map(item => item.i)).toEqual(['a', 'b', 'a-copy']);
    expect(last.find(item => item.i === 'a-copy')).toMatchObject({ x: 0, y: 2, w: 2, h: 2 });
    expect(onLayoutUpdated).toHaveBeenCalledTimes(1);
    expect(container.querySelectorAll('[data-grid-item-id]')).toHaveLength(3);
  });

  it('numbers further copies', async () => {
    const { api } = await setup();
    expect(api.duplicateItem('a')).toBe('a-copy');
    await tick();
    expect(api.duplicateItem('a')).toBe('a-copy-2');
  });

  it('returns null and changes nothing for an unknown id', async () => {
    const onLayoutUpdated = vi.fn();
    const { api, changes } = await setup({ onLayoutUpdated });
    const before = changes.length;
    expect(api.duplicateItem('nope')).toBeNull();
    await tick();
    expect(changes).toHaveLength(before);
    expect(onLayoutUpdated).not.toHaveBeenCalled();
  });

  it('copies a numeric id', async () => {
    const { api } = await setup({ initial: [{ i: 4, x: 0, y: 0, w: 1, h: 1 }] });
    expect(api.duplicateItem(4)).toBe('4-copy');
  });

  it('never mutates the layout the consumer passed in', async () => {
    const initial = scattered();
    const { api } = await setup({ initial });
    api.duplicateItem('a');
    await tick();
    expect(initial).toEqual(scattered());
  });
});

describe('GridLayout methods: lifetime', () => {
  it('is safe after the grid was destroyed', async () => {
    const onLayoutUpdated = vi.fn();
    const { api, changes, unmount } = await setup({ onLayoutUpdated });
    unmount();
    const before = changes.length;
    expect(() => api.compactNow()).not.toThrow();
    expect(api.duplicateItem('a')).toBeNull();
    await tick();
    expect(changes).toHaveLength(before);
    expect(onLayoutUpdated).not.toHaveBeenCalled();
  });

  it('returns the current layout from compactNow after destroy', async () => {
    const { api, unmount } = await setup();
    unmount();
    expect(api.compactNow().map(item => item.i)).toEqual(['a', 'b']);
  });
});
