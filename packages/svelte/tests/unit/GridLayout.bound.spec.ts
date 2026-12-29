/**
 * Unit tests for two-way binding of the GridLayout layout prop.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { ECompactType } from 'keystone-dashboard-layout-core';
import type { TLayout } from 'keystone-dashboard-layout-core';
import type { IGridContext, IGridLayoutApi } from '../../src/index';
import BoundStateGrid from '../fixtures/BoundStateGrid.svelte';
import type { IParentControl, IParentState } from '../fixtures/BoundStateGrid.svelte';
import MethodGrid from '../fixtures/MethodGrid.svelte';
import TestGrid from '../fixtures/TestGrid.svelte';

/**
 * What the other grid specs leave open: the two-way bindings of `selectedItems` and `maximizedItem` seen from a parent that owns the
 * state, the undo point every kind of change makes, the shared guide classes the guides are drawn with, the maximize button label
 * that comes from the ARIA labels, and the class that raises a grid while one of its items is dragged.
 */

const three = (): TLayout => [
  { i: 'a', x: 0, y: 0, w: 2, h: 2 },
  { i: 'b', x: 4, y: 0, w: 2, h: 2 },
  { i: 'c', x: 8, y: 0, w: 2, h: 2 },
];

const item = (container: HTMLElement, id: string): HTMLElement => container.querySelector<HTMLElement>(`[data-grid-item-id="${id}"]`) as HTMLElement;
const root = (container: HTMLElement): HTMLElement => container.querySelector<HTMLElement>('.kdl-grid-layout') as HTMLElement;
const idsWithClass = (container: HTMLElement, className: string): string[] =>
  [...container.querySelectorAll<HTMLElement>(`.${className}`)].map(node => node.dataset.gridItemId as string).sort();

/** Clicks an element the way a browser does. */
async function click(el: HTMLElement): Promise<void> {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await tick();
}

beforeEach(() => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => 1210);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GridLayout: bound selectedItems', () => {
  /** Renders the parent that owns the selection and returns what it holds, and the setters that change it. */
  async function setup(): Promise<{ container: HTMLElement; states: IParentState[]; control: () => IParentControl }> {
    const states: IParentState[] = [];
    let control: IParentControl | undefined;
    const { container } = render(BoundStateGrid, {
      props: { initial: three(), multiSelect: true, onState: (state: IParentState) => states.push(state), control: (set: IParentControl) => { control = set; } },
    });
    await tick();
    return { container, states, control: () => control as IParentControl };
  }

  it('starts with nothing selected', async () => {
    const { container, states } = await setup();
    expect(states.at(-1)?.selected).toEqual([]);
    expect(idsWithClass(container, 'kdl-grid-item--selected')).toEqual([]);
  });

  it('writes a click back to the parent', async () => {
    const { container, states } = await setup();
    await click(item(container, 'a'));
    expect(states.at(-1)?.selected).toEqual(['a']);
  });

  it('writes a change made by a modifier click back to the parent', async () => {
    const { container, states } = await setup();
    await click(item(container, 'a'));
    item(container, 'b').dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }));
    await tick();
    expect(states.at(-1)?.selected).toEqual(['a', 'b']);
  });

  it('writes the cleared selection back when the background is clicked', async () => {
    const { container, states } = await setup();
    await click(item(container, 'a'));
    await click(root(container));
    expect(states.at(-1)?.selected).toEqual([]);
  });

  it('selects the items the parent sets, and drops them again when the parent clears them', async () => {
    const { container, control } = await setup();
    control().setSelected(['b', 'c']);
    await tick();
    expect(idsWithClass(container, 'kdl-grid-item--selected')).toEqual(['b', 'c']);
    control().setSelected([]);
    await tick();
    expect(idsWithClass(container, 'kdl-grid-item--selected')).toEqual([]);
  });

  it('keeps the parent in step when the selection changes from both sides', async () => {
    const { container, states, control } = await setup();
    control().setSelected(['c']);
    await tick();
    await click(item(container, 'a'));
    expect(states.at(-1)?.selected).toEqual(['a']);
    expect(idsWithClass(container, 'kdl-grid-item--selected')).toEqual(['a']);
  });
});

describe('GridLayout: bound maximizedItem', () => {
  async function setup(): Promise<{ container: HTMLElement; states: IParentState[]; control: () => IParentControl }> {
    const states: IParentState[] = [];
    let control: IParentControl | undefined;
    const { container } = render(BoundStateGrid, {
      props: { initial: three(), showMaximizeButton: true, onState: (state: IParentState) => states.push(state), control: (set: IParentControl) => { control = set; } },
    });
    await tick();
    return { container, states, control: () => control as IParentControl };
  }

  it('starts with nothing maximized', async () => {
    const { container, states } = await setup();
    expect(states.at(-1)?.maximized).toBeNull();
    expect(root(container).classList.contains('kdl-grid-layout--maximized')).toBe(false);
  });

  it('writes a maximize and a restore from the button back to the parent', async () => {
    const { container, states } = await setup();
    await click(item(container, 'a').querySelector('[data-kdl-maximize-button]') as HTMLElement);
    expect(states.at(-1)?.maximized).toBe('a');
    await click(item(container, 'a').querySelector('[data-kdl-maximize-button]') as HTMLElement);
    expect(states.at(-1)?.maximized).toBeNull();
  });

  it('maximizes the item the parent sets, switches to another one and restores when the parent sets null', async () => {
    const { container, control } = await setup();
    control().setMaximized('b');
    await tick();
    expect(idsWithClass(container, 'kdl-grid-item--maximized')).toEqual(['b']);
    expect(root(container).classList.contains('kdl-grid-layout--maximized')).toBe(true);
    control().setMaximized('c');
    await tick();
    expect(idsWithClass(container, 'kdl-grid-item--maximized')).toEqual(['c']);
    control().setMaximized(null);
    await tick();
    expect(idsWithClass(container, 'kdl-grid-item--maximized')).toEqual([]);
    expect(root(container).classList.contains('kdl-grid-layout--maximized')).toBe(false);
  });

  it('gives the other items their places back after a restore', async () => {
    const { container, control } = await setup();
    const before = item(container, 'b').getAttribute('style');
    control().setMaximized('a');
    await tick();
    control().setMaximized(null);
    await tick();
    expect(item(container, 'b').getAttribute('style')).toBe(before);
  });
});

describe('GridLayout: the maximize button label', () => {
  const label = (container: HTMLElement): string => (item(container, 'a').querySelector('[data-kdl-maximize-button]')?.textContent ?? '').trim();

  it('comes from the ARIA labels, and follows the state', async () => {
    const { container } = render(TestGrid, {
      props: { layout: three(), showMaximizeButton: true, ariaLabels: { maximizeButton: 'Enlarge panel', restoreButton: 'Shrink panel' } },
    });
    expect(label(container)).toBe('Enlarge panel');
    await click(item(container, 'a').querySelector('[data-kdl-maximize-button]') as HTMLElement);
    expect(label(container)).toBe('Shrink panel');
    await click(item(container, 'a').querySelector('[data-kdl-maximize-button]') as HTMLElement);
    expect(label(container)).toBe('Enlarge panel');
  });

  it('keeps the default for the label that is not overridden', async () => {
    const { container } = render(TestGrid, { props: { layout: three(), showMaximizeButton: true, ariaLabels: { restoreButton: 'Shrink panel' } } });
    expect(label(container)).not.toBe('');
    expect(label(container)).not.toBe('Shrink panel');
  });
});

describe('GridLayout: undo points', () => {
  /** Renders the method harness with undo on, and hands back the instance, the context and every layout written back. */
  async function setup(props: Record<string, unknown> = {}): Promise<{ api: IGridLayoutApi; context: IGridContext; changes: TLayout[] }> {
    let api: IGridLayoutApi | undefined;
    let context: IGridContext | undefined;
    const changes: TLayout[] = [];
    render(MethodGrid, {
      props: {
        initial: three(),
        enableUndoRedo: true,
        onChange: (layout: TLayout) => changes.push(layout),
        onReady: (grid: IGridLayoutApi) => { api = grid; },
        probe: (grid: IGridContext) => { context = grid; },
        ...props,
      },
    });
    await tick();
    return { api: api as IGridLayoutApi, context: context as IGridContext, changes };
  }

  const entry = (layout: TLayout | undefined, id: string) => (layout as TLayout).find(candidate => candidate.i === id);

  it('makes a whole drag one point', async () => {
    const { api, context, changes } = await setup();
    context.beginGesture('a', 'drag');
    context.moveItem('a', 5, 0, false);
    context.moveItem('a', 6, 0, false);
    context.moveItem('a', 6, 0, true);
    await tick();
    expect(entry(changes.at(-1), 'a')?.x).toBe(6);
    expect(api.undo()).toBe(true);
    await tick();
    expect(entry(changes.at(-1), 'a')?.x).toBe(0);
    expect(api.canUndo()).toBe(false);
  });

  it('makes a whole resize one point', async () => {
    const { api, context, changes } = await setup();
    context.beginGesture('a', 'resize');
    context.resizeItem('a', 3, 2, false);
    context.resizeItem('a', 4, 2, true);
    await tick();
    expect(entry(changes.at(-1), 'a')?.w).toBe(4);
    expect(api.undo()).toBe(true);
    await tick();
    expect(entry(changes.at(-1), 'a')?.w).toBe(2);
    expect(api.canUndo()).toBe(false);
  });

  it('makes a duplicate one point', async () => {
    const { api, changes } = await setup();
    api.duplicateItem('a');
    await tick();
    expect(changes.at(-1)).toHaveLength(4);
    expect(api.undo()).toBe(true);
    await tick();
    expect(changes.at(-1)).toHaveLength(3);
    expect(api.canUndo()).toBe(false);
  });

  it('makes a compact one point', async () => {
    const { api, changes } = await setup({
      initial: [{ i: 'a', x: 0, y: 4, w: 2, h: 2 }, { i: 'b', x: 4, y: 0, w: 2, h: 2 }],
      compactType: ECompactType.NONE,
    });
    expect(entry(changes.at(-1), 'a')?.y).toBe(4);
    api.compactNow();
    await tick();
    expect(entry(changes.at(-1), 'a')?.y).toBe(0);
    expect(api.undo()).toBe(true);
    await tick();
    expect(entry(changes.at(-1), 'a')?.y).toBe(4);
    expect(api.canUndo()).toBe(false);
  });

  it('keeps one point for each kind of change, in order', async () => {
    const { api, context, changes } = await setup();
    context.beginGesture('a', 'resize');
    context.resizeItem('a', 3, 2, true);
    await tick();
    api.duplicateItem('c');
    await tick();
    expect(changes.at(-1)).toHaveLength(4);
    expect(api.undo()).toBe(true);
    await tick();
    expect(changes.at(-1)).toHaveLength(3);
    expect(entry(changes.at(-1), 'a')?.w).toBe(3);
    expect(api.undo()).toBe(true);
    await tick();
    expect(entry(changes.at(-1), 'a')?.w).toBe(2);
    expect(api.canUndo()).toBe(false);
  });
});

describe('GridLayout: spacing guides', () => {
  type TDragSender = (event: { type: string; clientX: number; clientY: number }) => void;

  /** Sends the three events of a drag to an item's engine; the last one only when `end` is set. */
  async function dragBy(el: HTMLElement, dx: number, end: boolean): Promise<void> {
    const send = (el as unknown as { __nativeDragHandler: TDragSender }).__nativeDragHandler;
    send({ type: 'dragstart', clientX: 0, clientY: 0 });
    await tick();
    send({ type: 'dragmove', clientX: dx, clientY: 0 });
    await tick();
    if(end) {
      send({ type: 'dragend', clientX: dx, clientY: 0 });
      await tick();
    }
  }

  const row = (): TLayout => [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }, { i: 'b', x: 4, y: 0, w: 2, h: 2 }];

  it('draws a spacing badge with the shared class while dragging, and removes it when the drag ends', async () => {
    const { container } = render(TestGrid, { props: { layout: row(), showSpacingGuides: true } });
    await dragBy(item(container, 'b'), 100, false);
    const badge = container.querySelector('.kdl-grid-spacing-indicator');
    expect(badge).not.toBeNull();
    expect(badge?.getAttribute('aria-hidden')).toBe('true');
    expect(badge?.hasAttribute('data-kdl-spacing')).toBe(true);
    expect(badge?.textContent).toMatch(/^\d+ cols?$/);
    await dragBy(item(container, 'b'), 100, true);
    expect(container.querySelector('.kdl-grid-spacing-indicator')).toBeNull();
  });

  it('draws no alignment guide when only the spacing guides are on, and no spacing badge when only the alignment guides are on', async () => {
    const spacingOnly = render(TestGrid, { props: { layout: row(), showSpacingGuides: true } });
    await dragBy(item(spacingOnly.container, 'b'), 100, false);
    expect(spacingOnly.container.querySelector('.kdl-grid-alignment-guide')).toBeNull();
    spacingOnly.unmount();
    const alignmentOnly = render(TestGrid, { props: { layout: row(), showAlignmentGuides: true } });
    await dragBy(item(alignmentOnly.container, 'b'), 100, false);
    expect(alignmentOnly.container.querySelector('.kdl-grid-spacing-indicator')).toBeNull();
    expect(alignmentOnly.container.querySelector('.kdl-grid-alignment-guide')).not.toBeNull();
  });
});

describe('GridLayout: the grid that is being dragged from', () => {
  it('carries the active-drag class while one of its items is dragged, and drops it afterwards', async () => {
    let context: IGridContext | undefined;
    const { container } = render(TestGrid, { props: { layout: three(), probe: (grid: IGridContext) => { context = grid; } } });
    expect(root(container).classList.contains('kdl-grid-layout--active-drag')).toBe(false);
    context?.beginGesture('a', 'drag');
    await tick();
    expect(root(container).classList.contains('kdl-grid-layout--active-drag')).toBe(true);
    context?.endGesture('a');
    await tick();
    expect(root(container).classList.contains('kdl-grid-layout--active-drag')).toBe(false);
  });
});
