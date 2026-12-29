/**
 * Unit tests for the advanced GridLayout features: cross-grid drag, outside drop, maximize and guides.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { findCrossGridZoneAt } from 'keystone-dashboard-layout-core/gridlayout/helpers/cross-grid-registry';
import type { TLayout } from 'keystone-dashboard-layout-core';
import type { IGridLayoutApi } from '../../src/index';
import MethodGrid from '../fixtures/MethodGrid.svelte';
import RemovableGrid from '../fixtures/RemovableGrid.svelte';
import TestGrid from '../fixtures/TestGrid.svelte';

const three = (): TLayout => [
  { i: 'a', x: 0, y: 0, w: 2, h: 2 },
  { i: 'b', x: 4, y: 0, w: 2, h: 2 },
  { i: 'c', x: 8, y: 0, w: 2, h: 2 },
];

const item = (container: HTMLElement, id: string): HTMLElement => container.querySelector<HTMLElement>(`[data-grid-item-id="${id}"]`) as HTMLElement;
const root = (container: HTMLElement): HTMLElement => container.querySelector<HTMLElement>('.kdl-grid-layout') as HTMLElement;
const selectedIds = (container: HTMLElement): string[] =>
  [...container.querySelectorAll<HTMLElement>('[data-selected="true"]')].map(node => (node.dataset.testid ?? '').replace('content-', ''));

/** Clicks an element the way a browser does, with the modifier keys held. */
async function click(el: HTMLElement, modifiers: MouseEventInit = {}): Promise<void> {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, ...modifiers }));
  await tick();
}

/** Renders the method harness and returns the bound instance and every layout written back. */
async function setupMethods(props: Record<string, unknown> = {}): Promise<{ api: IGridLayoutApi; changes: TLayout[]; container: HTMLElement; unmount: () => void }> {
  let api: IGridLayoutApi | undefined;
  const changes: TLayout[] = [];
  const { container, unmount } = render(MethodGrid, {
    props: { initial: three(), onChange: (layout: TLayout) => changes.push(layout), onReady: (grid: IGridLayoutApi) => { api = grid; }, ...props },
  });
  await tick();
  return { api: api as IGridLayoutApi, changes, container, unmount };
}

beforeEach(() => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => 1210);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GridLayout: selection', () => {
  it('ignores clicks while multiSelect is off', async () => {
    const onSelectionChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout: three(), onSelectionChanged } });
    await click(item(container, 'a'));
    expect(selectedIds(container)).toEqual([]);
    expect(onSelectionChanged).not.toHaveBeenCalled();
  });

  it('selects an item on click and replaces the selection on the next plain click', async () => {
    const onSelectionChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout: three(), multiSelect: true, onSelectionChanged } });
    await click(item(container, 'a'));
    expect(selectedIds(container)).toEqual(['a']);
    await click(item(container, 'b'));
    expect(selectedIds(container)).toEqual(['b']);
    expect(onSelectionChanged).toHaveBeenLastCalledWith(['b']);
  });

  it('adds and removes items with Ctrl and with Cmd', async () => {
    const { container } = render(TestGrid, { props: { layout: three(), multiSelect: true } });
    await click(item(container, 'a'));
    await click(item(container, 'b'), { ctrlKey: true });
    expect(selectedIds(container)).toEqual(['a', 'b']);
    await click(item(container, 'c'), { metaKey: true });
    expect(selectedIds(container)).toEqual(['a', 'b', 'c']);
    await click(item(container, 'b'), { ctrlKey: true });
    expect(selectedIds(container)).toEqual(['a', 'c']);
  });

  it('selects a range from the anchor with Shift', async () => {
    const { container } = render(TestGrid, { props: { layout: three(), multiSelect: true } });
    await click(item(container, 'a'));
    await click(item(container, 'c'), { shiftKey: true });
    expect(selectedIds(container).sort()).toEqual(['a', 'b', 'c']);
  });

  it('clears the selection when the background is clicked', async () => {
    const onSelectionChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout: three(), multiSelect: true, onSelectionChanged } });
    await click(item(container, 'a'));
    await click(root(container));
    expect(selectedIds(container)).toEqual([]);
    expect(onSelectionChanged).toHaveBeenLastCalledWith([]);
  });

  it('does not report a click on the background when nothing is selected', async () => {
    const onSelectionChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout: three(), multiSelect: true, onSelectionChanged } });
    await click(root(container));
    expect(onSelectionChanged).not.toHaveBeenCalled();
    await click(item(container, 'a'));
    expect(onSelectionChanged).toHaveBeenCalledTimes(1);
  });

  it('reports every click on an item, like the Vue package, even when the item is already the only one selected', async () => {
    const onSelectionChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout: three(), multiSelect: true, onSelectionChanged } });
    await click(item(container, 'a'));
    await click(item(container, 'a'));
    expect(onSelectionChanged).toHaveBeenCalledTimes(2);
    expect(onSelectionChanged).toHaveBeenLastCalledWith(['a']);
  });

  it('follows a change of the bound selectedItems', async () => {
    const { container, rerender } = render(TestGrid, { props: { layout: three(), multiSelect: true, selectedItems: [] } });
    await rerender({ selectedItems: ['b', 'c'] });
    await tick();
    expect(selectedIds(container).sort()).toEqual(['b', 'c']);
  });

  it('exposes the selection through the methods', async () => {
    const onSelectionChanged = vi.fn();
    // The method harness renders bare items, so the selection is read from what the grid reports.
    const { api } = await setupMethods({ multiSelect: true, onSelectionChanged });
    api.selectItem('a');
    expect(onSelectionChanged).toHaveBeenLastCalledWith(['a']);
    api.selectItem('b', true);
    expect(onSelectionChanged).toHaveBeenLastCalledWith(['a', 'b']);
    api.toggleItemSelection('a');
    expect(onSelectionChanged).toHaveBeenLastCalledWith(['b']);
    api.deselectItem('b');
    expect(onSelectionChanged).toHaveBeenLastCalledWith([]);
    api.selectItem('c');
    api.clearSelection();
    expect(onSelectionChanged).toHaveBeenLastCalledWith([]);
  });

  it('does nothing through the methods while multiSelect is off', async () => {
    const onSelectionChanged = vi.fn();
    const { api } = await setupMethods({ onSelectionChanged });
    api.selectItem('a');
    api.toggleItemSelection('b');
    api.deselectItem('a');
    api.clearSelection();
    await tick();
    expect(onSelectionChanged).not.toHaveBeenCalled();
  });

  it('drops an item that leaves the layout from the selection', async () => {
    const onSelectionChanged = vi.fn();
    const { container, getByTestId } = render(RemovableGrid, { props: { initial: three(), multiSelect: true, onSelectionChanged } });
    await click(item(container, 'a'));
    await click(item(container, 'b'), { ctrlKey: true });
    expect(onSelectionChanged).toHaveBeenLastCalledWith(['a', 'b']);
    await click(getByTestId('remove-b'));
    await tick();
    expect(onSelectionChanged).toHaveBeenLastCalledWith(['a']);
  });

  it('clears the selection when the layout is replaced by one with other items', async () => {
    const { container, rerender } = render(TestGrid, { props: { layout: three(), multiSelect: true } });
    await click(item(container, 'a'));
    await rerender({ layout: [{ i: 'x', x: 0, y: 0, w: 2, h: 2 }] });
    await tick();
    expect(selectedIds(container)).toEqual([]);
  });
});

describe('GridLayout: align and distribute', () => {
  const scattered = (): TLayout => [
    { i: 'a', x: 0, y: 0, w: 2, h: 2 },
    { i: 'b', x: 4, y: 0, w: 2, h: 2 },
    { i: 'c', x: 10, y: 0, w: 2, h: 2 },
  ];

  it('aligns the selected items and reports the change', async () => {
    const onLayoutUpdated = vi.fn();
    const { api, changes } = await setupMethods({ initial: scattered(), multiSelect: true, onLayoutUpdated });
    api.selectItem('b');
    api.selectItem('c', true);
    await tick();
    expect(api.alignSelected('left')).toBe(true);
    await tick();
    const last = changes.at(-1) as TLayout;
    expect(last.find(entry => entry.i === 'c')?.x).toBe(4);
    expect(onLayoutUpdated).toHaveBeenCalled();
  });

  it('is a no-op for fewer than two selected items', async () => {
    const { api, changes } = await setupMethods({ initial: scattered(), multiSelect: true });
    api.selectItem('b');
    await tick();
    const before = changes.length;
    expect(api.alignSelected('left')).toBe(false);
    expect(api.distributeSelected('horizontal')).toBe(false);
    await tick();
    expect(changes).toHaveLength(before);
  });

  it('distributes three selected items evenly', async () => {
    const { api, changes } = await setupMethods({ initial: scattered(), multiSelect: true });
    api.selectItem('a');
    api.selectItem('b', true);
    api.selectItem('c', true);
    await tick();
    api.distributeSelected('horizontal');
    await tick();
    const last = changes.at(-1) as TLayout;
    expect(last.find(entry => entry.i === 'b')?.x).toBe(5);
  });

  it('does nothing while multiSelect is off', async () => {
    const { api } = await setupMethods({ initial: scattered() });
    expect(api.alignSelected('left')).toBe(false);
    expect(api.distributeSelected('horizontal')).toBe(false);
  });
});

describe('GridLayout: undo and redo', () => {
  it('is off by default', async () => {
    const { api } = await setupMethods();
    api.duplicateItem('a');
    await tick();
    expect(api.canUndo()).toBe(false);
    expect(api.undo()).toBe(false);
    expect(api.redo()).toBe(false);
  });

  it('undoes and redoes a change made through a method', async () => {
    const { api, changes } = await setupMethods({ enableUndoRedo: true });
    expect(api.canUndo()).toBe(false);
    api.duplicateItem('a');
    await tick();
    expect(api.canUndo()).toBe(true);
    expect(changes.at(-1)).toHaveLength(4);
    expect(api.undo()).toBe(true);
    await tick();
    expect(changes.at(-1)).toHaveLength(3);
    expect(api.canRedo()).toBe(true);
    expect(api.redo()).toBe(true);
    await tick();
    expect(changes.at(-1)).toHaveLength(4);
    expect(api.canRedo()).toBe(false);
  });

  it('returns false when there is nothing to undo or redo', async () => {
    const { api } = await setupMethods({ enableUndoRedo: true });
    expect(api.undo()).toBe(false);
    expect(api.redo()).toBe(false);
  });

  it('forgets the history on clearHistory but keeps the layout', async () => {
    const { api, changes } = await setupMethods({ enableUndoRedo: true });
    api.duplicateItem('a');
    await tick();
    api.clearHistory();
    expect(api.canUndo()).toBe(false);
    expect(changes.at(-1)).toHaveLength(4);
  });

  it('keeps no more steps than undoHistoryLimit', async () => {
    const { api } = await setupMethods({ enableUndoRedo: true, undoHistoryLimit: 2 });
    for(let count = 0; count < 4; count += 1) {
      api.duplicateItem('a');
      await tick();
    }
    let undone = 0;
    while(api.undo()) {
      undone += 1;
      await tick();
    }
    expect(undone).toBe(2);
  });

  it('undoes with Ctrl+Z and redoes with Ctrl+Shift+Z and Ctrl+Y', async () => {
    const { api, container, changes } = await setupMethods({ enableUndoRedo: true });
    api.duplicateItem('a');
    await tick();
    const press = async (init: KeyboardEventInit): Promise<boolean> => {
      const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
      item(container, 'a').dispatchEvent(event);
      await tick();
      return event.defaultPrevented;
    };
    expect(await press({ key: 'z', ctrlKey: true })).toBe(true);
    expect(changes.at(-1)).toHaveLength(3);
    expect(await press({ key: 'z', ctrlKey: true, shiftKey: true })).toBe(true);
    expect(changes.at(-1)).toHaveLength(4);
    await press({ key: 'z', ctrlKey: true });
    expect(await press({ key: 'y', ctrlKey: true })).toBe(true);
    expect(changes.at(-1)).toHaveLength(4);
  });

  it('ignores the shortcuts while it is off', async () => {
    const { api, container, changes } = await setupMethods();
    api.duplicateItem('a');
    await tick();
    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'z', ctrlKey: true });
    item(container, 'a').dispatchEvent(event);
    await tick();
    expect(event.defaultPrevented).toBe(false);
    expect(changes.at(-1)).toHaveLength(4);
  });

  it('is safe after the grid was destroyed', async () => {
    const { api, unmount } = await setupMethods({ enableUndoRedo: true });
    api.duplicateItem('a');
    await tick();
    unmount();
    expect(api.undo()).toBe(false);
    expect(api.canUndo()).toBe(false);
  });
});

describe('GridLayout: maximize', () => {
  it('maximizes an item, hides the others and restores them', async () => {
    const onMaximizedItemUpdate = vi.fn();
    const { api, container } = await setupMethods({ onMaximizedItemUpdate });
    api.maximize('a');
    await tick();
    expect(item(container, 'a').classList.contains('kdl-grid-item--maximized')).toBe(true);
    expect(item(container, 'b').style.display).toBe('none');
    expect(root(container).classList.contains('kdl-grid-layout--maximized')).toBe(true);
    expect(onMaximizedItemUpdate).toHaveBeenLastCalledWith('a');
    api.restore();
    await tick();
    expect(item(container, 'b').style.display).not.toBe('none');
    expect(root(container).classList.contains('kdl-grid-layout--maximized')).toBe(false);
    expect(onMaximizedItemUpdate).toHaveBeenLastCalledWith(null);
  });

  it('does not report a request that changes nothing', async () => {
    const onMaximizedItemUpdate = vi.fn();
    const { api } = await setupMethods({ onMaximizedItemUpdate });
    api.restore();
    api.maximize('a');
    api.maximize('a');
    await tick();
    expect(onMaximizedItemUpdate).toHaveBeenCalledTimes(1);
  });

  it('toggles', async () => {
    const { api, container } = await setupMethods();
    api.toggleMaximize('a');
    await tick();
    expect(item(container, 'a').classList.contains('kdl-grid-item--maximized')).toBe(true);
    api.toggleMaximize('b');
    await tick();
    expect(item(container, 'b').classList.contains('kdl-grid-item--maximized')).toBe(true);
    api.toggleMaximize('b');
    await tick();
    expect(root(container).classList.contains('kdl-grid-layout--maximized')).toBe(false);
  });

  it('ignores an id that is not in the layout', async () => {
    const onMaximizedItemUpdate = vi.fn();
    const { api, container } = await setupMethods({ onMaximizedItemUpdate });
    api.maximize('nope');
    await tick();
    expect(onMaximizedItemUpdate).not.toHaveBeenCalled();
    expect(root(container).classList.contains('kdl-grid-layout--maximized')).toBe(false);
  });

  it('starts maximized from the bound value', async () => {
    const { container } = render(TestGrid, { props: { layout: three(), maximizedItem: 'c' } });
    await tick();
    expect(item(container, 'c').classList.contains('kdl-grid-item--maximized')).toBe(true);
  });

  it('shows no button by default and one with showMaximizeButton', async () => {
    const plain = render(TestGrid, { props: { layout: three() } });
    expect(plain.container.querySelector('[data-kdl-maximize-button]')).toBeNull();
    plain.unmount();
    const { container } = render(TestGrid, { props: { layout: three(), showMaximizeButton: true } });
    expect(container.querySelectorAll('[data-kdl-maximize-button]')).toHaveLength(3);
  });

  it('lets the item prop override the grid-wide button setting', async () => {
    const { container } = render(TestGrid, { props: { layout: three(), showMaximizeButton: true, itemProps: { showMaximizeButton: false } } });
    expect(container.querySelector('[data-kdl-maximize-button]')).toBeNull();
  });

  it('toggles from the button without selecting the item, and the label follows the state', async () => {
    const onSelectionChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout: three(), showMaximizeButton: true, multiSelect: true, onSelectionChanged } });
    const button = item(container, 'a').querySelector('[data-kdl-maximize-button]') as HTMLElement;
    const before = button.textContent;
    await click(button);
    expect(item(container, 'a').classList.contains('kdl-grid-item--maximized')).toBe(true);
    expect(onSelectionChanged).not.toHaveBeenCalled();
    const after = (item(container, 'a').querySelector('[data-kdl-maximize-button]') as HTMLElement).textContent;
    expect(after).not.toBe(before);
    await click(item(container, 'a').querySelector('[data-kdl-maximize-button]') as HTMLElement);
    expect(root(container).classList.contains('kdl-grid-layout--maximized')).toBe(false);
  });

  it('puts the focus on the maximize button when it is pressed, so Escape reaches the grid in browsers that do not focus a clicked button', async () => {
    const { container } = render(TestGrid, { props: { layout: three(), showMaximizeButton: true } });
    const button = item(container, 'a').querySelector('[data-kdl-maximize-button]') as HTMLElement;
    expect(document.activeElement).not.toBe(button);
    await click(button);
    expect(document.activeElement).toBe(item(container, 'a').querySelector('[data-kdl-maximize-button]'));
    (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }));
    await tick();
    expect(root(container).classList.contains('kdl-grid-layout--maximized')).toBe(false);
  });

  it('restores on Escape', async () => {
    const { api, container } = await setupMethods();
    api.maximize('a');
    await tick();
    item(container, 'a').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }));
    await tick();
    expect(root(container).classList.contains('kdl-grid-layout--maximized')).toBe(false);
  });

  it('restores on its own when the maximized item leaves the layout', async () => {
    const onMaximizedItemUpdate = vi.fn();
    const { container, rerender } = render(TestGrid, { props: { layout: three(), maximizedItem: 'c', onMaximizedItemUpdate } });
    await rerender({ layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }] });
    await tick();
    expect(onMaximizedItemUpdate).toHaveBeenLastCalledWith(null);
    expect(root(container).classList.contains('kdl-grid-layout--maximized')).toBe(false);
  });

  it('does nothing after the grid was destroyed', async () => {
    const onMaximizedItemUpdate = vi.fn();
    const { api, unmount } = await setupMethods({ onMaximizedItemUpdate });
    unmount();
    api.maximize('a');
    api.restore();
    api.toggleMaximize('a');
    expect(onMaximizedItemUpdate).not.toHaveBeenCalled();
  });
});

describe('GridLayout: guides', () => {
  type TDragSender = (event: { type: string; clientX: number; clientY: number }) => void;

  async function dragTo(el: HTMLElement, dx: number, dy: number, end: boolean): Promise<void> {
    const send = (el as unknown as { __nativeDragHandler: TDragSender }).__nativeDragHandler;
    send({ type: 'dragstart', clientX: 0, clientY: 0 });
    await tick();
    send({ type: 'dragmove', clientX: dx, clientY: dy });
    await tick();
    if(end) {
      send({ type: 'dragend', clientX: dx, clientY: dy });
      await tick();
    }
  }

  it('draws no guide by default', async () => {
    const { container } = render(TestGrid, { props: { layout: three() } });
    await dragTo(item(container, 'a'), 0, 300, false);
    expect(container.querySelector('[data-kdl-guide]')).toBeNull();
    expect(container.querySelector('[data-kdl-spacing]')).toBeNull();
  });

  it('draws alignment guides while dragging and removes them when the drag ends', async () => {
    const layout: TLayout = [
      { i: 'a', x: 0, y: 0, w: 2, h: 2 },
      { i: 'b', x: 4, y: 3, w: 2, h: 2 },
    ];
    const { container } = render(TestGrid, { props: { layout, showAlignmentGuides: true } });
    await dragTo(item(container, 'a'), 400, 0, false);
    expect(container.querySelectorAll('[data-kdl-guide]').length).toBeGreaterThan(0);
    expect(container.querySelector('.kdl-grid-alignment-guide')?.getAttribute('aria-hidden')).toBe('true');
    const send = (item(container, 'a') as unknown as { __nativeDragHandler: TDragSender }).__nativeDragHandler;
    send({ type: 'dragend', clientX: 400, clientY: 0 });
    await tick();
    expect(container.querySelector('[data-kdl-guide]')).toBeNull();
  });
});

describe('GridLayout: cross-grid registration', () => {
  const bounds = { left: 0, top: 0, right: 500, bottom: 500, width: 500, height: 500, x: 0, y: 0 } as DOMRect;

  it('is not registered by default', async () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(bounds);
    render(TestGrid, { props: { layout: three(), layoutId: 'plain' } });
    await tick();
    expect(findCrossGridZoneAt(10, 10, 'other')).toBeUndefined();
  });

  it('registers while allowCrossGridDrag is on and unregisters on destroy', async () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(bounds);
    const { unmount } = render(TestGrid, { props: { layout: three(), layoutId: 'zone-a', allowCrossGridDrag: true } });
    await tick();
    expect(findCrossGridZoneAt(10, 10, 'other')?.layoutId).toBe('zone-a');
    expect(findCrossGridZoneAt(10, 10, 'zone-a')).toBeUndefined();
    unmount();
    expect(findCrossGridZoneAt(10, 10, 'other')).toBeUndefined();
  });

  it('unregisters when allowCrossGridDrag is switched off', async () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(bounds);
    const { rerender } = render(TestGrid, { props: { layout: three(), layoutId: 'zone-b', allowCrossGridDrag: true } });
    await tick();
    await rerender({ allowCrossGridDrag: false });
    await tick();
    expect(findCrossGridZoneAt(10, 10, 'other')).toBeUndefined();
  });

  it('takes an accepted item into the layout and reports it', async () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(bounds);
    const onCrossGridItemDropped = vi.fn();
    const { container } = render(MethodGrid, { props: { initial: three(), layoutId: 'zone-c', allowCrossGridDrag: true, onCrossGridItemDropped } });
    await tick();
    findCrossGridZoneAt(10, 10, 'other')?.acceptDrop({ i: 'z', x: 0, y: 0, w: 2, h: 2 }, 'other');
    await tick();
    expect(onCrossGridItemDropped).toHaveBeenCalledTimes(1);
    expect(onCrossGridItemDropped.mock.calls[0][0]).toMatchObject({ sourceLayoutId: 'other', item: { i: 'z' } });
    expect(container.querySelector('[data-grid-item-id="z"]')).not.toBeNull();
  });

  it('reports a refused drop and keeps the layout', async () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(bounds);
    const onCrossGridDropRejected = vi.fn();
    const { container } = render(MethodGrid, {
      props: { initial: three(), layoutId: 'zone-d', allowCrossGridDrag: true, disableExternalDrop: true, onCrossGridDropRejected },
    });
    await tick();
    const zone = findCrossGridZoneAt(10, 10, 'other');
    expect(zone?.isExternalDropDisabled()).toBe(true);
    zone?.rejectDrop('z', 'other');
    expect(onCrossGridDropRejected).toHaveBeenCalledWith({ itemId: 'z', sourceLayoutId: 'other' });
    expect(container.querySelectorAll('[data-grid-item-id]')).toHaveLength(3);
  });
});

describe('GridLayout: outside drop', () => {
  /** Dispatches a native drag event the way a browser would, with a fake data transfer. */
  function drag(el: HTMLElement, type: string, data: string | null, point = { clientX: 0, clientY: 0 }): Event {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.assign(event, point, { dataTransfer: { getData: () => data ?? '', types: ['text/plain'] } });
    el.dispatchEvent(event);
    return event;
  }

  const bounds = { left: 0, top: 0, right: 1210, bottom: 600, width: 1210, height: 600, x: 0, y: 0 } as DOMRect;

  it('is off by default', async () => {
    const onItemDroppedFromOutside = vi.fn();
    const { container } = render(TestGrid, { props: { layout: three(), onItemDroppedFromOutside } });
    drag(root(container), 'drop', JSON.stringify({ i: 'n' }));
    expect(onItemDroppedFromOutside).not.toHaveBeenCalled();
  });

  it('shows a live preview while dragging over and hides it after leaving', async () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(bounds);
    const { container } = render(TestGrid, { props: { layout: three(), allowOutsideDrop: true } });
    await tick();
    drag(root(container), 'dragenter', '{}');
    drag(root(container), 'dragover', '{}', { clientX: 300, clientY: 100 });
    await tick();
    expect(container.querySelector('[data-kdl-placeholder]')).not.toBeNull();
    drag(root(container), 'dragleave', '{}');
    await tick();
    expect(container.querySelector('[data-kdl-placeholder]')).toBeNull();
  });

  it('hands the parsed payload, placed where it was dropped, to the callback', async () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(bounds);
    const onItemDroppedFromOutside = vi.fn();
    const { container } = render(TestGrid, {
      props: { layout: three(), allowOutsideDrop: true, outsideDropWidth: 3, outsideDropHeight: 1, onItemDroppedFromOutside },
    });
    await tick();
    drag(root(container), 'drop', JSON.stringify({ i: 'n', title: 'New' }), { clientX: 0, clientY: 0 });
    await tick();
    expect(onItemDroppedFromOutside).toHaveBeenCalledTimes(1);
    expect(onItemDroppedFromOutside.mock.calls[0][0]).toMatchObject({ i: 'n', title: 'New', x: 0, y: 0, w: 3, h: 1 });
    expect(container.querySelector('[data-kdl-placeholder]')).toBeNull();
  });

  it.each([
    ['an empty payload', ''],
    ['text that is not JSON', 'not json'],
    ['a payload without an id', JSON.stringify({ title: 'x' })],
    ['a payload that is not an object', JSON.stringify([1, 2])],
  ])('ignores %s without an error', async (_name, data) => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(bounds);
    const onItemDroppedFromOutside = vi.fn();
    const { container } = render(TestGrid, { props: { layout: three(), allowOutsideDrop: true, onItemDroppedFromOutside } });
    await tick();
    expect(() => drag(root(container), 'drop', data)).not.toThrow();
    expect(onItemDroppedFromOutside).not.toHaveBeenCalled();
  });

  it('leaves a drag alone when outsideDropAccept refuses it', async () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(bounds);
    const onItemDroppedFromOutside = vi.fn();
    const { container } = render(TestGrid, { props: { layout: three(), allowOutsideDrop: true, outsideDropAccept: () => false, onItemDroppedFromOutside } });
    await tick();
    const event = drag(root(container), 'dragover', '{}');
    drag(root(container), 'drop', JSON.stringify({ i: 'n' }));
    expect(event.defaultPrevented).toBe(false);
    expect(onItemDroppedFromOutside).not.toHaveBeenCalled();
  });

  it('stops listening when it is switched off', async () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(bounds);
    const onItemDroppedFromOutside = vi.fn();
    const { container, rerender } = render(TestGrid, { props: { layout: three(), allowOutsideDrop: true, onItemDroppedFromOutside } });
    await tick();
    await rerender({ allowOutsideDrop: false });
    await tick();
    drag(root(container), 'drop', JSON.stringify({ i: 'n' }));
    expect(onItemDroppedFromOutside).not.toHaveBeenCalled();
  });
});
