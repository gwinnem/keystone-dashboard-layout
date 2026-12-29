/**
 * Unit tests for how GridItem drives the shared drag and resize engine.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import type { TLayout } from 'keystone-dashboard-layout-core';
import TestGrid from '../fixtures/TestGrid.svelte';

/**
 * The pointer engines come from the core package, whose window listeners are only attached when an engine is created. The item
 * creates them in an effect, which never runs during server rendering, so the SSR render touches no window listener. These tests
 * spy on the core factories to prove that the item uses them, and releases them again.
 */

const draggable = vi.hoisted(() => ({ destroy: vi.fn() }));
const resizable = vi.hoisted(() => ({ destroy: vi.fn() }));
const createNativeDraggable = vi.hoisted(() => vi.fn());
const createNativeResizable = vi.hoisted(() => vi.fn());

vi.mock('keystone-dashboard-layout-core', async importOriginal => {
  const actual = await importOriginal<typeof import('keystone-dashboard-layout-core')>();
  createNativeDraggable.mockImplementation(() => draggable);
  createNativeResizable.mockImplementation(() => resizable);
  return { ...actual, createNativeDraggable, createNativeResizable };
});

const layoutOf = (): TLayout => [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }, { i: 'b', x: 2, y: 0, w: 2, h: 2 }];

// Cleared before each test, not after: the previous test's component is unmounted by the testing library's own cleanup, which can run
// after a hook of ours and would record its `destroy` calls into the next test.
beforeEach(() => {
  vi.clearAllMocks();
});

describe('GridItem: core pointer engines', () => {
  it('attaches one drag engine per item, to the item element', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    expect(createNativeDraggable).toHaveBeenCalledTimes(2);
    const elements = createNativeDraggable.mock.calls.map(call => call[0] as HTMLElement);
    expect(elements).toEqual(Array.from(container.querySelectorAll('[data-grid-item-id]')));
  });

  it('attaches one resize engine per item, with the handle elements', () => {
    render(TestGrid, { props: { layout: [layoutOf()[0]] } });
    expect(createNativeResizable).toHaveBeenCalledTimes(1);
    const handles = createNativeResizable.mock.calls[0][1] as Record<string, HTMLElement>;
    expect(Object.keys(handles).sort()).toEqual(['e', 'n', 'ne', 'nw', 's', 'se', 'sw', 'w']);
    expect(handles.n.dataset.kdlResizeHandle).toBe('n');
  });

  it('attaches no resize engine to an item that cannot be resized', () => {
    render(TestGrid, { props: { layout: [layoutOf()[0]], isResizable: false } });
    expect(createNativeResizable).not.toHaveBeenCalled();
    expect(createNativeDraggable).toHaveBeenCalledTimes(1);
  });

  it('releases both engines when the item is destroyed', () => {
    const view = render(TestGrid, { props: { layout: [layoutOf()[0]] } });
    expect(draggable.destroy).not.toHaveBeenCalled();
    expect(resizable.destroy).not.toHaveBeenCalled();
    view.unmount();
    expect(draggable.destroy).toHaveBeenCalledTimes(1);
    expect(resizable.destroy).toHaveBeenCalledTimes(1);
  });

  it('reports each engine enabled only while the item can be dragged or resized', () => {
    render(TestGrid, { props: { layout: [layoutOf()[0]] } });
    expect((createNativeDraggable.mock.calls[0][1] as () => { enabled: boolean })().enabled).toBe(true);
    expect((createNativeResizable.mock.calls[0][2] as () => { enabled: boolean })().enabled).toBe(true);
    vi.clearAllMocks();
    render(TestGrid, { props: { layout: [{ ...layoutOf()[0], isStatic: true }] } });
    expect((createNativeDraggable.mock.calls[0][1] as () => { enabled: boolean })().enabled).toBe(false);
  });

  it('asks the drag engine for its options when a gesture starts, not once', () => {
    render(TestGrid, { props: { layout: [layoutOf()[0]], itemProps: { dragAllowFrom: '.grip' } } });
    const options = createNativeDraggable.mock.calls[0][1] as () => { enabled: boolean; allowFrom: string | null };
    expect(options()).toMatchObject({ enabled: true, allowFrom: '.grip' });
  });
});
