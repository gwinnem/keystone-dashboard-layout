import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { tick } from 'svelte';
import type { TLayout } from 'keystone-dashboard-layout-core';
import TestGrid from '../fixtures/TestGrid.svelte';

/**
 * The advanced features together (acceptance criteria of the advanced-interaction epic): each one is off by default, as in the Vue
 * package, and switched on all at once they do not get in each other's way. Everything is driven by the keyboard and the buttons,
 * the same paths a pointer user ends on, so no pointer geometry is needed.
 */

const item = (container: HTMLElement, id: string): HTMLElement => container.querySelector<HTMLElement>(`[data-grid-item-id="${id}"]`) as HTMLElement;

/** Presses a key on an element the way a browser does; returns whether the default action was prevented. */
async function press(el: HTMLElement, key: string, init: KeyboardEventInit = {}): Promise<boolean> {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(event);
  await tick();
  return event.defaultPrevented;
}

const last = <T>(spy: ReturnType<typeof vi.fn>): T => spy.mock.calls.at(-1)?.[0] as T;

/** Where an item stands in a layout, as `[x, y]`. */
const at = (layout: TLayout, id: string): [number, number] => {
  const entry = layout.find(candidate => candidate.i === id);
  return [entry?.x as number, entry?.y as number];
};

const three = (): TLayout => [
  { i: 'a', x: 0, y: 0, w: 2, h: 2 },
  { i: 'b', x: 2, y: 0, w: 2, h: 2 },
  { i: 'c', x: 4, y: 0, w: 2, h: 2 },
];

beforeEach(() => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => 1210);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('every advanced feature is off by default', () => {
  it('shows no maximize button, no guide, no placeholder and no selection state', () => {
    const { container } = render(TestGrid, { props: { layout: three() } });
    expect(container.querySelector('[data-kdl-maximize-button]')).toBeNull();
    expect(container.querySelector('[data-kdl-guide]')).toBeNull();
    expect(container.querySelector('[data-kdl-spacing]')).toBeNull();
    expect(container.querySelector('[data-kdl-placeholder]')).toBeNull();
    expect(container.querySelector('.kdl-grid-layout--maximized')).toBeNull();
  });

  it('selects nothing: a click or a Space press reports no selection', async () => {
    const onSelectionChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout: three(), onSelectionChanged } });
    item(container, 'a').click();
    await press(item(container, 'a'), ' ');
    expect(onSelectionChanged).not.toHaveBeenCalled();
    expect(container.querySelector('[data-testid="content-a"]')?.getAttribute('data-selected')).toBe('false');
  });

  it('keeps no history: undo does nothing and the key is left to the browser', async () => {
    const onLayoutUpdated = vi.fn();
    const { container } = render(TestGrid, { props: { layout: three(), onLayoutUpdated } });
    await press(item(container, 'a'), 'ArrowRight');
    const afterMove = last<TLayout>(onLayoutUpdated);
    expect(await press(item(container, 'a'), 'z', { ctrlKey: true })).toBe(false);
    expect(last<TLayout>(onLayoutUpdated)).toBe(afterMove);
  });

  it('does not snap a move to the other items', async () => {
    const onItemMoved = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }, { i: 'b', x: 5, y: 0, w: 2, h: 2 }], onItemMoved } });
    await press(item(container, 'a'), 'ArrowRight');
    expect(onItemMoved).toHaveBeenLastCalledWith('a', 1, 0);
  });
});

describe('the advanced features switched on together', () => {
  const everything = {
    multiSelect: true,
    enableUndoRedo: true,
    showAlignmentGuides: true,
    showSpacingGuides: true,
    showMaximizeButton: true,
    allowCrossGridDrag: true,
    layoutId: 'combined',
  };

  it('moves a keyboard selection as one group and undoes it as one step', async () => {
    const onLayoutUpdated = vi.fn();
    const { container } = render(TestGrid, { props: { layout: three(), ...everything, onLayoutUpdated } });
    await press(item(container, 'a'), ' ');
    await press(item(container, 'b'), ' ', { ctrlKey: true });
    await press(item(container, 'a'), 'ArrowRight');
    const moved = last<TLayout>(onLayoutUpdated);
    expect(at(moved, 'a')[0]).toBe(1);
    expect(at(moved, 'b')[0]).toBe(3);
    await press(item(container, 'a'), 'z', { ctrlKey: true });
    const undone = last<TLayout>(onLayoutUpdated);
    expect(at(undone, 'a')).toEqual([0, 0]);
    expect(at(undone, 'b')).toEqual([2, 0]);
    expect(at(undone, 'c')).toEqual([4, 0]);
    await press(item(container, 'a'), 'z', { ctrlKey: true, shiftKey: true });
    expect(at(last<TLayout>(onLayoutUpdated), 'a')[0]).toBe(1);
  });

  it('leaves no guide, spacing badge or drag state behind after a move, with snapping on as well', async () => {
    const { container } = render(TestGrid, { props: { layout: three(), ...everything, snapToGrid: true } });
    await press(item(container, 'a'), 'ArrowRight');
    await press(item(container, 'a'), 'ArrowDown');
    expect(container.querySelector('[data-kdl-guide]')).toBeNull();
    expect(container.querySelector('[data-kdl-spacing]')).toBeNull();
    expect(container.querySelector('[data-kdl-placeholder]')).toBeNull();
    expect(container.querySelector('.kdl-grid-layout--active-drag')).toBeNull();
  });

  it('keeps the selection while an item is maximized and restored, and Escape then clears it', async () => {
    const onSelectionChanged = vi.fn();
    const onMaximizedItemUpdate = vi.fn();
    const { container } = render(TestGrid, { props: { layout: three(), ...everything, onSelectionChanged, onMaximizedItemUpdate } });
    await press(item(container, 'a'), ' ');
    await press(item(container, 'b'), ' ', { ctrlKey: true });
    (item(container, 'a').querySelector('[data-kdl-maximize-button]') as HTMLElement).click();
    await tick();
    expect(onMaximizedItemUpdate).toHaveBeenLastCalledWith('a');
    expect(last<string[]>(onSelectionChanged)).toEqual(['a', 'b']);
    await press(item(container, 'a'), 'Escape');
    expect(onMaximizedItemUpdate).toHaveBeenLastCalledWith(null);
    expect(last<string[]>(onSelectionChanged)).toEqual(['a', 'b']);
    await press(item(container, 'a'), 'Escape');
    expect(last<string[]>(onSelectionChanged)).toEqual([]);
  });

  it('records a keyboard resize of the selection as a single undo step too', async () => {
    const onLayoutUpdated = vi.fn();
    const { container } = render(TestGrid, { props: { layout: three(), ...everything, onLayoutUpdated } });
    await press(item(container, 'a'), ' ');
    await press(item(container, 'b'), ' ', { ctrlKey: true });
    await press(item(container, 'a'), 'ArrowDown', { shiftKey: true });
    const grown = last<TLayout>(onLayoutUpdated);
    expect(grown.find(entry => entry.i === 'a')?.h).toBe(3);
    expect(grown.find(entry => entry.i === 'b')?.h).toBe(3);
    await press(item(container, 'a'), 'z', { ctrlKey: true });
    const undone = last<TLayout>(onLayoutUpdated);
    expect(undone.find(entry => entry.i === 'a')?.h).toBe(2);
    expect(undone.find(entry => entry.i === 'b')?.h).toBe(2);
  });

  it('keeps working after the selection was cleared: a lone move changes only the moved item', async () => {
    const onLayoutUpdated = vi.fn();
    const { container } = render(TestGrid, { props: { layout: three(), ...everything, onLayoutUpdated } });
    await press(item(container, 'a'), ' ');
    await press(item(container, 'b'), ' ', { ctrlKey: true });
    await press(item(container, 'b'), 'Escape');
    await press(item(container, 'a'), 'ArrowRight');
    const result = last<TLayout>(onLayoutUpdated);
    expect(at(result, 'a')[0]).toBe(1);
    // `b` is pushed out of the way, not carried along: its column is the one it had.
    expect(at(result, 'b')[0]).toBe(2);
  });
});
