/**
 * Unit tests for the guard paths of GridItem: gestures that must be ignored or cancelled.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tick } from 'svelte';
import { render } from '@testing-library/svelte';
import { registerCrossGridZone } from 'keystone-dashboard-layout-core/gridlayout/helpers/cross-grid-registry';
import type { INativeDragEvent, INativeResizeEvent, TLayout } from 'keystone-dashboard-layout-core';
import TestGrid from '../fixtures/TestGrid.svelte';

/**
 * The guards of `GridItem`'s gesture handlers: the paths a real pointer cannot normally reach (an event with no start, a handler that
 * outlives the capability it was made for, a second gesture while another item is busy) and the two outcomes of a drag that the
 * ordinary specs do not reach (the click that follows it, and a drop onto another grid).
 */

/** Container width the grid measures: 12 columns and a 10px margin make one column step 100px. */
const WIDTH = 1210;
const COL_STEP = 100;

type TDragHandler = (event: Pick<INativeDragEvent, 'type' | 'clientX' | 'clientY'> & Partial<INativeDragEvent>) => void;
type TResizeHandler = (event: Pick<INativeResizeEvent, 'type' | 'clientX' | 'clientY' | 'edges'> & Partial<INativeResizeEvent>) => void;

/** The recording stand-in from `tests/setup.ts`. */
interface IObserverMock {
  callback: (entries: unknown[], observer: unknown) => void;
  observe: ReturnType<typeof vi.fn>;
}
const observers = (): IObserverMock[] => (globalThis.ResizeObserver as unknown as { instances: IObserverMock[] }).instances;

const layoutOf = (): TLayout => [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }];
const item = (container: HTMLElement, id = 'a'): HTMLElement => container.querySelector<HTMLElement>(`[data-grid-item-id="${id}"]`) as HTMLElement;
const placeholder = (container: HTMLElement): HTMLElement | null => container.querySelector<HTMLElement>('[data-kdl-placeholder]');
const dragHandler = (el: HTMLElement): TDragHandler => (el as unknown as { __nativeDragHandler: TDragHandler }).__nativeDragHandler;
const resizeHandler = (el: HTMLElement): TResizeHandler => (el as unknown as { __nativeResizeHandler: TResizeHandler }).__nativeResizeHandler;
const edges = { top: false, right: true, bottom: true, left: false };

/** Runs a complete drag through the engine callback. */
async function drag(el: HTMLElement, dx: number, dy: number, { end = true }: { end?: boolean } = {}): Promise<void> {
  const send = dragHandler(el);
  send({ type: 'dragstart', clientX: 0, clientY: 0 });
  await tick();
  send({ type: 'dragmove', clientX: dx, clientY: dy });
  await tick();
  if(end) {
    send({ type: 'dragend', clientX: dx, clientY: dy });
    await tick();
  }
}

/** Presses a key on an element the way a browser does; returns whether the default action was prevented. */
async function press(el: HTMLElement, key: string): Promise<boolean> {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  el.dispatchEvent(event);
  await tick();
  return event.defaultPrevented;
}

beforeEach(() => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(WIDTH);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GridItem: events without a start', () => {
  it('ignores a drag move and a drag end that never had a start', async () => {
    const onMoved = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { onMoved } } });
    const send = dragHandler(item(container));
    send({ type: 'dragmove', clientX: 2 * COL_STEP, clientY: 0 });
    await tick();
    send({ type: 'dragend', clientX: 2 * COL_STEP, clientY: 0 });
    await tick();
    expect(onMoved).not.toHaveBeenCalled();
    expect(placeholder(container)).toBeNull();
    expect(container.querySelector('.kdl-grid-layout--active-drag')).toBeNull();
  });

  it('ignores a resize move and a resize end that never had a start', async () => {
    const onResized = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { onResized } } });
    const send = resizeHandler(item(container));
    send({ type: 'resizemove', clientX: COL_STEP, clientY: COL_STEP, edges });
    await tick();
    send({ type: 'resizeend', clientX: COL_STEP, clientY: COL_STEP, edges });
    await tick();
    expect(onResized).not.toHaveBeenCalled();
    expect(placeholder(container)).toBeNull();
    expect(container.querySelector('.kdl-grid-layout--active-drag')).toBeNull();
  });
});

describe('GridItem: handlers that outlive the capability', () => {
  it('starts no resize once the item has stopped being resizable', async () => {
    const onResized = vi.fn();
    const { container, rerender } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { onResized } } });
    const send = resizeHandler(item(container));
    await rerender({ itemProps: { onResized, isResizable: false } });
    send({ type: 'resizestart', clientX: 0, clientY: 0, edges });
    await tick();
    send({ type: 'resizemove', clientX: COL_STEP, clientY: COL_STEP, edges });
    await tick();
    expect(container.querySelector('.kdl-grid-layout--active-drag')).toBeNull();
    expect(placeholder(container)).toBeNull();
    expect(onResized).not.toHaveBeenCalled();
  });
});

describe('GridItem: a second gesture', () => {
  it('leaves the keyboard alone while another item is being dragged', async () => {
    const onItemMoved = vi.fn();
    const layout: TLayout = [
      { i: 'a', x: 0, y: 0, w: 2, h: 2 },
      { i: 'b', x: 6, y: 0, w: 2, h: 2 },
    ];
    const { container } = render(TestGrid, { props: { layout, onItemMoved } });
    await drag(item(container, 'b'), COL_STEP, 0, { end: false });
    expect(await press(item(container, 'a'), 'ArrowRight')).toBe(false);
    expect(onItemMoved).not.toHaveBeenCalled();
  });
});

describe('GridItem: the click after a drag', () => {
  it('ignores the click that ends a drag, and reacts to the next one', async () => {
    const { container, getByTestId } = render(TestGrid, { props: { layout: layoutOf(), multiSelect: true } });
    await drag(item(container), 2 * COL_STEP, 0);
    item(container).click();
    await tick();
    expect(getByTestId('content-a').dataset.selected).toBe('false');
    item(container).click();
    await tick();
    expect(getByTestId('content-a').dataset.selected).toBe('true');
  });

  it('selects on a plain click when no drag came before it', async () => {
    const { container, getByTestId } = render(TestGrid, { props: { layout: layoutOf(), multiSelect: true } });
    item(container).click();
    await tick();
    expect(getByTestId('content-a').dataset.selected).toBe('true');
  });
});

describe('GridItem: a drop onto another grid', () => {
  it('hands the item to the grid under the pointer and leaves its own layout', async () => {
    const acceptDrop = vi.fn();
    const unregister = registerCrossGridZone({
      layoutId: 'drop-target',
      isExternalDropDisabled: () => false,
      getRect: () => ({ left: 1000, top: 1000, right: 1600, bottom: 1600, width: 600, height: 600, x: 1000, y: 1000 }) as DOMRect,
      acceptDrop,
      rejectDrop: vi.fn(),
    });
    try {
      const onMoved = vi.fn();
      const { container, queryByTestId } = render(TestGrid, {
        props: { layout: [...layoutOf(), { i: 'b', x: 6, y: 0, w: 2, h: 2 }], layoutId: 'drop-source', allowCrossGridDrag: true, itemProps: { onMoved } },
      });
      await tick();
      await drag(item(container), 1100, 1100);
      expect(acceptDrop).toHaveBeenCalledTimes(1);
      expect(acceptDrop.mock.calls[0][0]).toMatchObject({ i: 'a' });
      expect(acceptDrop.mock.calls[0][1]).toBe('drop-source');
      expect(queryByTestId('content-a')).toBeNull();
      expect(queryByTestId('content-b')).not.toBeNull();
      expect(onMoved).not.toHaveBeenCalled();
      expect(container.querySelector('.kdl-grid-layout--active-drag')).toBeNull();
      expect(placeholder(container)).toBeNull();
    } finally {
      unregister();
    }
  });
});

describe('GridItem: autoHeight with content that already fits', () => {
  it('leaves the layout alone when the content needs the rows the item has', async () => {
    const onLayoutUpdated = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { autoHeight: true }, onLayoutUpdated } });
    const wrapper = container.querySelector('.kdl-grid-item-auto-height-wrapper') as HTMLElement;
    // Two rows of 150px with a 10px gap are 310px; the item is already two rows high.
    vi.spyOn(wrapper, 'getBoundingClientRect').mockReturnValue({ height: 310 } as DOMRect);
    const observer = observers().find(candidate => candidate.observe.mock.calls.some(call => call[0] === wrapper)) as IObserverMock;
    observer.callback([{ target: wrapper }], observer);
    await tick();
    expect(onLayoutUpdated).not.toHaveBeenCalled();
  });
});
