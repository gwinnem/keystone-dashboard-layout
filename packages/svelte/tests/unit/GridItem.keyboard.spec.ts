import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { tick } from 'svelte';
import type { TLayout } from 'keystone-dashboard-layout-core';
import TestGrid from '../fixtures/TestGrid.svelte';

const item = (container: HTMLElement, id = 'a'): HTMLElement => container.querySelector<HTMLElement>(`[data-grid-item-id="${id}"]`) as HTMLElement;

/** Presses a key on an element the way a browser does; returns whether the default action was prevented. */
async function press(el: HTMLElement, key: string, init: KeyboardEventInit = {}): Promise<boolean> {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(event);
  await tick();
  return event.defaultPrevented;
}

const last = (spy: ReturnType<typeof vi.fn>): TLayout => spy.mock.calls.at(-1)?.[0] as TLayout;

beforeEach(() => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => 1210);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GridItem: focus and roles', () => {
  it('makes an item that can be moved or resized focusable, with a group role', () => {
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }] } });
    expect(item(container).getAttribute('tabindex')).toBe('0');
    expect(item(container).getAttribute('role')).toBe('group');
    expect(item(container).getAttribute('aria-roledescription')).toBeTruthy();
  });

  it('leaves a static item out of the tab order, without a role', () => {
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true }] } });
    expect(item(container).hasAttribute('tabindex')).toBe(false);
    expect(item(container).hasAttribute('role')).toBe(false);
  });

  it('is focusable when it can only be moved, or only be resized', () => {
    const moveOnly = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], isResizable: false } });
    expect(item(moveOnly.container).getAttribute('tabindex')).toBe('0');
    moveOnly.unmount();
    const resizeOnly = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], isDraggable: false } });
    expect(item(resizeOnly.container).getAttribute('tabindex')).toBe('0');
    resizeOnly.unmount();
    const neither = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], isDraggable: false, isResizable: false } });
    expect(item(neither.container).hasAttribute('tabindex')).toBe(false);
  });
});

describe('GridItem: moving with the keyboard', () => {
  it('moves the item one cell and reports it like a pointer drag', async () => {
    const onLayoutUpdated = vi.fn();
    const onItemMoved = vi.fn();
    const onItemMove = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], onLayoutUpdated, onItemMoved, onItemMove } });
    expect(await press(item(container), 'ArrowRight')).toBe(true);
    expect(last(onLayoutUpdated)[0]).toMatchObject({ x: 1, y: 0 });
    expect(onItemMove).toHaveBeenCalledWith('a', 1, 0);
    expect(onItemMoved).toHaveBeenCalledWith('a', 1, 0);
  });

  it('moves down and back up', async () => {
    const onLayoutUpdated = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }, { i: 'b', x: 6, y: 0, w: 2, h: 2 }], onLayoutUpdated } });
    await press(item(container), 'ArrowDown');
    await press(item(container), 'ArrowRight');
    expect(last(onLayoutUpdated).find(entry => entry.i === 'a')).toMatchObject({ x: 1 });
  });

  it('keeps focus on the item after the move', async () => {
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }] } });
    item(container).focus();
    await press(item(container), 'ArrowRight');
    expect(document.activeElement).toBe(item(container));
    await press(item(container), 'ArrowRight');
    expect(document.activeElement).toBe(item(container));
  });

  it('shows no placeholder or drag state afterwards', async () => {
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }] } });
    await press(item(container), 'ArrowRight');
    expect(container.querySelector('[class*="placeholder"]')).toBeNull();
    expect(container.querySelector('[class*="active-drag"]')).toBeNull();
  });

  it('takes the key but changes nothing at the edge', async () => {
    const onLayoutUpdated = vi.fn();
    const onItemMoved = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], onLayoutUpdated, onItemMoved } });
    expect(await press(item(container), 'ArrowLeft')).toBe(true);
    expect(await press(item(container), 'ArrowUp')).toBe(true);
    expect(onItemMoved).not.toHaveBeenCalled();
    expect(onLayoutUpdated).not.toHaveBeenCalled();
  });

  it('stops at the right edge', async () => {
    const onItemMoved = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 10, y: 0, w: 2, h: 2 }], onItemMoved } });
    await press(item(container), 'ArrowRight');
    expect(onItemMoved).not.toHaveBeenCalled();
  });

  it('follows the visual direction in a mirrored grid', async () => {
    const onItemMoved = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 3, y: 0, w: 2, h: 2 }], isMirrored: true, onItemMoved } });
    await press(item(container), 'ArrowRight');
    expect(onItemMoved).toHaveBeenLastCalledWith('a', 2, 0);
    await press(item(container), 'ArrowLeft');
    expect(onItemMoved).toHaveBeenLastCalledWith('a', 3, 0);
  });

  it('does not move a static item, and leaves the key alone', async () => {
    const onItemMoved = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true }], onItemMoved } });
    expect(await press(item(container), 'ArrowRight')).toBe(false);
    expect(onItemMoved).not.toHaveBeenCalled();
  });

  it('does not move an item that is not draggable, or when edit mode is off', async () => {
    const onItemMoved = vi.fn();
    const notDraggable = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], isDraggable: false, onItemMoved } });
    expect(await press(item(notDraggable.container), 'ArrowRight')).toBe(false);
    notDraggable.unmount();
    const noEdit = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], enableEditMode: false, onItemMoved } });
    expect(await press(item(noEdit.container), 'ArrowRight')).toBe(false);
    expect(onItemMoved).not.toHaveBeenCalled();
  });

  it('pushes the item in the way, as a pointer drag does', async () => {
    const onLayoutUpdated = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }, { i: 'b', x: 2, y: 0, w: 2, h: 2 }], onLayoutUpdated } });
    await press(item(container), 'ArrowRight');
    const result = last(onLayoutUpdated);
    expect(result.find(entry => entry.i === 'a')).toMatchObject({ x: 1, y: 0 });
    expect(result.find(entry => entry.i === 'b')?.y).toBeGreaterThan(0);
  });

  it('leaves modified arrows alone', async () => {
    const onItemMoved = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], onItemMoved } });
    expect(await press(item(container), 'ArrowRight', { ctrlKey: true })).toBe(false);
    expect(await press(item(container), 'ArrowRight', { altKey: true })).toBe(false);
    expect(await press(item(container), 'ArrowRight', { metaKey: true })).toBe(false);
    expect(onItemMoved).not.toHaveBeenCalled();
  });

  it('leaves arrows typed into a field inside the item alone', async () => {
    const onItemMoved = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], onItemMoved } });
    const input = document.createElement('input');
    item(container).appendChild(input);
    expect(await press(input, 'ArrowRight')).toBe(false);
    expect(onItemMoved).not.toHaveBeenCalled();
  });

  it('moves the whole selection together', async () => {
    const onLayoutUpdated = vi.fn();
    const layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }, { i: 'b', x: 4, y: 0, w: 2, h: 2 }];
    const { container } = render(TestGrid, { props: { layout, multiSelect: true, selectedItems: ['a', 'b'], onLayoutUpdated } });
    await tick();
    await press(item(container), 'ArrowRight');
    const result = last(onLayoutUpdated);
    expect(result.find(entry => entry.i === 'a')).toMatchObject({ x: 1 });
    expect(result.find(entry => entry.i === 'b')).toMatchObject({ x: 5 });
  });
});

describe('GridItem: resizing with the keyboard', () => {
  it('resizes by one cell with Shift and an arrow, reporting it like a pointer resize', async () => {
    const onLayoutUpdated = vi.fn();
    const onItemResized = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], onLayoutUpdated, onItemResized } });
    expect(await press(item(container), 'ArrowRight', { shiftKey: true })).toBe(true);
    expect(last(onLayoutUpdated)[0]).toMatchObject({ w: 3, h: 2 });
    expect(onItemResized.mock.calls.at(-1)?.slice(0, 3)).toEqual(['a', 2, 3]);
    await press(item(container), 'ArrowDown', { shiftKey: true });
    expect(last(onLayoutUpdated)[0]).toMatchObject({ w: 3, h: 3 });
  });

  it('shrinks, down to one cell', async () => {
    const onLayoutUpdated = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], onLayoutUpdated } });
    await press(item(container), 'ArrowLeft', { shiftKey: true });
    await press(item(container), 'ArrowUp', { shiftKey: true });
    expect(last(onLayoutUpdated)[0]).toMatchObject({ w: 1, h: 1 });
    const before = onLayoutUpdated.mock.calls.length;
    await press(item(container), 'ArrowLeft', { shiftKey: true });
    await press(item(container), 'ArrowUp', { shiftKey: true });
    expect(onLayoutUpdated).toHaveBeenCalledTimes(before);
  });

  it('respects the item size limits from the layout and from the prop', async () => {
    const onItemResized = vi.fn();
    const fromLayout = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2, maxW: 2, minH: 2 }], onItemResized } });
    await press(item(fromLayout.container), 'ArrowRight', { shiftKey: true });
    await press(item(fromLayout.container), 'ArrowUp', { shiftKey: true });
    expect(onItemResized).not.toHaveBeenCalled();
    fromLayout.unmount();
    const fromProp = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], itemProps: { maxH: 2, minW: 2 }, onItemResized } });
    await press(item(fromProp.container), 'ArrowDown', { shiftKey: true });
    await press(item(fromProp.container), 'ArrowLeft', { shiftKey: true });
    expect(onItemResized).not.toHaveBeenCalled();
  });

  it('stays inside the columns', async () => {
    const onItemResized = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 10, y: 0, w: 2, h: 2 }], onItemResized } });
    await press(item(container), 'ArrowRight', { shiftKey: true });
    expect(onItemResized).not.toHaveBeenCalled();
  });

  it('does not resize an item that is not resizable, and leaves the key alone', async () => {
    const onItemResized = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], isResizable: false, onItemResized } });
    expect(await press(item(container), 'ArrowRight', { shiftKey: true })).toBe(false);
    expect(onItemResized).not.toHaveBeenCalled();
  });

  it('resizes the whole selection together', async () => {
    const onLayoutUpdated = vi.fn();
    const layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }, { i: 'b', x: 4, y: 0, w: 2, h: 2 }];
    const { container } = render(TestGrid, { props: { layout, multiSelect: true, selectedItems: ['a', 'b'], onLayoutUpdated } });
    await tick();
    await press(item(container), 'ArrowRight', { shiftKey: true });
    const result = last(onLayoutUpdated);
    expect(result.find(entry => entry.i === 'a')).toMatchObject({ w: 3 });
    expect(result.find(entry => entry.i === 'b')).toMatchObject({ w: 3 });
  });

  it('is undone as one step when undo is on', async () => {
    const onLayoutUpdated = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], enableUndoRedo: true, onLayoutUpdated } });
    await press(item(container), 'ArrowRight');
    expect(last(onLayoutUpdated)[0].x).toBe(1);
    await press(item(container), 'z', { ctrlKey: true });
    expect(last(onLayoutUpdated)[0].x).toBe(0);
  });
});

describe('GridItem: selecting with the keyboard', () => {
  const layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }, { i: 'b', x: 2, y: 0, w: 2, h: 2 }, { i: 'c', x: 4, y: 0, w: 2, h: 2 }];
  const lastIds = (spy: ReturnType<typeof vi.fn>): string[] => spy.mock.calls.at(-1)?.[0] as string[];

  it.each([[' '], ['Enter']])('%j selects only the focused item, like a plain click, and takes the key', async name => {
    const onSelectionChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout, multiSelect: true, onSelectionChanged } });
    expect(await press(item(container, 'a'), name)).toBe(true);
    expect(lastIds(onSelectionChanged)).toEqual(['a']);
    expect(container.querySelector('[data-testid="content-a"]')?.getAttribute('data-selected')).toBe('true');
    await press(item(container, 'b'), name);
    expect(lastIds(onSelectionChanged)).toEqual(['b']);
    expect(container.querySelector('[data-testid="content-a"]')?.getAttribute('data-selected')).toBe('false');
  });

  it('adds to the selection with Ctrl or Cmd, and removes an item that is already in it', async () => {
    const onSelectionChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout, multiSelect: true, onSelectionChanged } });
    await press(item(container, 'a'), ' ');
    await press(item(container, 'b'), ' ', { ctrlKey: true });
    expect(lastIds(onSelectionChanged)).toEqual(['a', 'b']);
    await press(item(container, 'c'), 'Enter', { metaKey: true });
    expect(lastIds(onSelectionChanged)).toEqual(['a', 'b', 'c']);
    await press(item(container, 'b'), ' ', { ctrlKey: true });
    expect(lastIds(onSelectionChanged)).toEqual(['a', 'c']);
  });

  it('selects the range from the anchor with Shift', async () => {
    const onSelectionChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout, multiSelect: true, onSelectionChanged } });
    await press(item(container, 'a'), ' ');
    await press(item(container, 'c'), ' ', { shiftKey: true });
    expect(lastIds(onSelectionChanged)).toEqual(['a', 'b', 'c']);
  });

  it('lets the selected items move together after a keyboard selection', async () => {
    const onLayoutUpdated = vi.fn();
    const { container } = render(TestGrid, { props: { layout, multiSelect: true, onLayoutUpdated } });
    await press(item(container, 'a'), ' ');
    await press(item(container, 'b'), ' ', { ctrlKey: true });
    await press(item(container, 'a'), 'ArrowRight');
    const result = last(onLayoutUpdated);
    expect(result.find(entry => entry.i === 'a')).toMatchObject({ x: 1 });
    expect(result.find(entry => entry.i === 'b')).toMatchObject({ x: 3 });
  });

  it('does nothing, and leaves the key to the browser, while multiSelect is off', async () => {
    const onSelectionChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout, onSelectionChanged } });
    expect(await press(item(container, 'a'), ' ')).toBe(false);
    expect(await press(item(container, 'a'), 'Enter')).toBe(false);
    expect(onSelectionChanged).not.toHaveBeenCalled();
  });

  it('leaves Alt+Space to the system', async () => {
    const onSelectionChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout, multiSelect: true, onSelectionChanged } });
    expect(await press(item(container, 'a'), ' ', { altKey: true })).toBe(false);
    expect(onSelectionChanged).not.toHaveBeenCalled();
  });

  it('leaves a key pressed on a control inside the item to that control', async () => {
    const onSelectionChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout, multiSelect: true, onSelectionChanged } });
    const button = document.createElement('button');
    item(container, 'a').appendChild(button);
    expect(await press(button, ' ')).toBe(false);
    expect(await press(button, 'Enter')).toBe(false);
    expect(onSelectionChanged).not.toHaveBeenCalled();
  });

  it('selects an item that cannot be moved or resized by the keyboard, since it can still be clicked', async () => {
    const onSelectionChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true }], multiSelect: true, onSelectionChanged } });
    // A static item is out of the tab order, but a key event that reaches it (a script, a screen reader) selects it like a click.
    expect(await press(item(container, 'a'), ' ')).toBe(true);
    expect(lastIds(onSelectionChanged)).toEqual(['a']);
  });

  it('clears the selection with Escape', async () => {
    const onSelectionChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout, multiSelect: true, onSelectionChanged } });
    await press(item(container, 'a'), ' ');
    await press(item(container, 'b'), ' ', { ctrlKey: true });
    await press(item(container, 'b'), 'Escape');
    expect(lastIds(onSelectionChanged)).toEqual([]);
    expect(container.querySelector('[data-testid="content-a"]')?.getAttribute('data-selected')).toBe('false');
  });

  it('reports nothing for Escape while nothing is selected, or without multiSelect', async () => {
    const onSelectionChanged = vi.fn();
    const nothing = render(TestGrid, { props: { layout, multiSelect: true, onSelectionChanged } });
    await press(item(nothing.container, 'a'), 'Escape');
    expect(onSelectionChanged).not.toHaveBeenCalled();
    nothing.unmount();
    const off = render(TestGrid, { props: { layout, onSelectionChanged } });
    await press(item(off.container, 'a'), 'Escape');
    expect(onSelectionChanged).not.toHaveBeenCalled();
  });

  it('keeps the selection when Escape is pressed in a field inside the item', async () => {
    const onSelectionChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout, multiSelect: true, onSelectionChanged } });
    await press(item(container, 'a'), ' ');
    const input = document.createElement('input');
    item(container, 'a').appendChild(input);
    await press(input, 'Escape');
    expect(lastIds(onSelectionChanged)).toEqual(['a']);
  });

  it('restores a maximized item with Escape and keeps the selection', async () => {
    const onSelectionChanged = vi.fn();
    const onMaximizedItemUpdate = vi.fn();
    const { container } = render(TestGrid, { props: { layout, multiSelect: true, maximizedItem: 'a', onSelectionChanged, onMaximizedItemUpdate } });
    await press(item(container, 'a'), ' ');
    await press(item(container, 'a'), 'Escape');
    expect(onMaximizedItemUpdate).toHaveBeenLastCalledWith(null);
    expect(lastIds(onSelectionChanged)).toEqual(['a']);
  });
});
