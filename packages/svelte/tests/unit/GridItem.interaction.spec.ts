/**
 * Unit tests for pointer drag and resize interaction on GridItem, including limits and handles.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tick } from 'svelte';
import { render } from '@testing-library/svelte';
import { ECompactType } from 'keystone-dashboard-layout-core';
import type { INativeDragEvent, INativeResizeEvent, TLayout, TResizeHandle } from 'keystone-dashboard-layout-core';
import BoundGrid from '../fixtures/BoundGrid.svelte';
import TestGrid from '../fixtures/TestGrid.svelte';

/**
 * Container width the grid measures in these specs. With 12 columns and a 10px margin the column width is 90, so one column step is
 * 100px across and, with the default 150px row height, one row step is 160px down.
 */
const WIDTH = 1210;
const COL_STEP = 100;
const ROW_STEP = 160;

type TDragHandler = (event: Pick<INativeDragEvent, 'type' | 'clientX' | 'clientY'> & Partial<INativeDragEvent>) => void;
type TResizeHandler = (event: Pick<INativeResizeEvent, 'type' | 'clientX' | 'clientY' | 'edges'> & Partial<INativeResizeEvent>) => void;

const item = (container: HTMLElement, id = 'a'): HTMLElement => container.querySelector<HTMLElement>(`[data-grid-item-id="${id}"]`) as HTMLElement;
const placeholder = (container: HTMLElement): HTMLElement | null => container.querySelector<HTMLElement>('[data-kdl-placeholder]');
const handle = (container: HTMLElement, name: TResizeHandle, id = 'a'): HTMLElement | null =>
  item(container, id).querySelector<HTMLElement>(`:scope > [data-kdl-resize-handle="${name}"]`);

/** Drives the item's drag engine through the same callback a real pointer gesture reaches, then lets Svelte settle. */
async function drag(el: HTMLElement, dx: number, dy: number, { end = true }: { end?: boolean } = {}): Promise<void> {
  const send = (el as unknown as { __nativeDragHandler: TDragHandler }).__nativeDragHandler;
  send({ type: 'dragstart', clientX: 0, clientY: 0 });
  await tick();
  send({ type: 'dragmove', clientX: dx, clientY: dy });
  await tick();
  if(end) {
    send({ type: 'dragend', clientX: dx, clientY: dy });
    await tick();
  }
}

/** Same for a resize from the edges `edges`. */
async function resize(el: HTMLElement, edges: Partial<INativeResizeEvent['edges']>, dx: number, dy: number, { end = true }: { end?: boolean } = {}): Promise<void> {
  const send = (el as unknown as { __nativeResizeHandler: TResizeHandler }).__nativeResizeHandler;
  const full = { top: false, right: false, bottom: false, left: false, ...edges };
  send({ type: 'resizestart', clientX: 0, clientY: 0, edges: full });
  await tick();
  send({ type: 'resizemove', clientX: dx, clientY: dy, edges: full });
  await tick();
  if(end) {
    send({ type: 'resizeend', clientX: dx, clientY: dy, edges: full });
    await tick();
  }
}

const layoutOf = (): TLayout => [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }];
const lastLayout = (onChange: ReturnType<typeof vi.fn>): TLayout => onChange.mock.calls.at(-1)?.[0] as TLayout;
const entry = (layout: TLayout, id: string): TLayout[number] => layout.find((l) => l.i === id) as TLayout[number];

beforeEach(() => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(WIDTH);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GridItem: dragging', () => {
  it('moves the item to the cell under the pointer when the drag ends', async () => {
    const onChange = vi.fn();
    const { container } = render(BoundGrid, { props: { initial: layoutOf(), onChange } });
    await drag(item(container), 5 * COL_STEP + 20, ROW_STEP + 20);
    // The row is 1 under the pointer, but a lone item floats back up to row 0 when the layout is compacted.
    expect(entry(lastLayout(onChange), 'a')).toMatchObject({ x: 5, y: 0 });
  });

  it('clamps the item inside the grid on the right and at the top', async () => {
    const onChange = vi.fn();
    const { container } = render(BoundGrid, { props: { initial: layoutOf(), onChange } });
    await drag(item(container), 40 * COL_STEP, -5 * ROW_STEP);
    expect(entry(lastLayout(onChange), 'a')).toMatchObject({ x: 10, y: 0 });
  });

  it('flags the item as dragging while the gesture runs and clears it afterwards', async () => {
    const { container, getByTestId } = render(TestGrid, { props: { layout: layoutOf() } });
    await drag(item(container), COL_STEP, 0, { end: false });
    expect(getByTestId('content-a').dataset.dragging).toBe('true');
    expect(container.querySelector('.kdl-grid-layout--active-drag')).not.toBeNull();
    (item(container) as unknown as { __nativeDragHandler: TDragHandler }).__nativeDragHandler({ type: 'dragend', clientX: COL_STEP, clientY: 0 });
    await tick();
    expect(getByTestId('content-a').dataset.dragging).toBe('false');
    expect(container.querySelector('.kdl-grid-layout--active-drag')).toBeNull();
  });

  it('shows a placeholder at the target cell during the drag and removes it at the end', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    expect(placeholder(container)).toBeNull();
    await drag(item(container), 3 * COL_STEP, 0, { end: false });
    const shown = placeholder(container);
    expect(shown).not.toBeNull();
    expect(shown?.getAttribute('aria-hidden')).toBe('true');
    (item(container) as unknown as { __nativeDragHandler: TDragHandler }).__nativeDragHandler({ type: 'dragend', clientX: 3 * COL_STEP, clientY: 0 });
    await tick();
    expect(placeholder(container)).toBeNull();
  });

  it('is not a move when the pointer never leaves the cell', async () => {
    const onMoved = vi.fn();
    const onMove = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { onMoved, onMove } } });
    await drag(item(container), 10, 10);
    expect(onMoved).not.toHaveBeenCalled();
    expect(onMove).not.toHaveBeenCalled();
    expect(placeholder(container)).toBeNull();
  });

  it('reports the move to the item callbacks', async () => {
    const onMoved = vi.fn();
    const onMove = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { onMoved, onMove } } });
    await drag(item(container), 2 * COL_STEP, 0);
    expect(onMove).toHaveBeenCalled();
    expect(onMoved).toHaveBeenCalledTimes(1);
  });

  it('does nothing for a static item', async () => {
    const onChange = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true }], onLayoutUpdated: onChange } });
    await drag(item(container), 3 * COL_STEP, 0);
    expect(placeholder(container)).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('does nothing when the item is not draggable', async () => {
    const onMoved = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { isDraggable: false, onMoved } } });
    await drag(item(container), 3 * COL_STEP, 0);
    expect(onMoved).not.toHaveBeenCalled();
    expect(placeholder(container)).toBeNull();
  });

  it('pushes a colliding item out of the way', async () => {
    const onChange = vi.fn();
    const layout: TLayout = [
      { i: 'a', x: 0, y: 0, w: 2, h: 2 },
      { i: 'b', x: 4, y: 0, w: 2, h: 2 },
    ];
    const { container } = render(BoundGrid, { props: { initial: layout, onChange } });
    await drag(item(container), 4 * COL_STEP, 0);
    const result = lastLayout(onChange);
    expect(entry(result, 'a')).toMatchObject({ x: 4, y: 0 });
    expect(entry(result, 'b').y).toBeGreaterThan(0);
  });

  it('ignores a second item starting a gesture while one is running', async () => {
    const layout: TLayout = [
      { i: 'a', x: 0, y: 0, w: 2, h: 2 },
      { i: 'b', x: 6, y: 0, w: 2, h: 2 },
    ];
    const { container, getByTestId } = render(TestGrid, { props: { layout } });
    await drag(item(container, 'a'), COL_STEP, 0, { end: false });
    await drag(item(container, 'b'), COL_STEP, 0, { end: false });
    expect(getByTestId('content-a').dataset.dragging).toBe('true');
    expect(getByTestId('content-b').dataset.dragging).toBe('false');
  });

  it('ends the gesture when the dragged item is removed mid-drag', async () => {
    const { container, rerender } = render(TestGrid, { props: { layout: layoutOf() } });
    await drag(item(container), COL_STEP, 0, { end: false });
    await rerender({ layout: [] });
    await tick();
    expect(container.querySelector('.kdl-grid-layout--active-drag')).toBeNull();
    expect(placeholder(container)).toBeNull();
  });

  it('starts a drag from a real pointer sequence past the activation distance', async () => {
    const onMoved = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { onMoved } } });
    const el = item(container);
    const fire = (type: string, x: number): void => {
      const event = new MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: 0 });
      Object.defineProperty(event, 'pointerId', { value: 1 });
      Object.defineProperty(event, 'pointerType', { value: 'mouse' });
      el.dispatchEvent(event);
    };
    fire('pointerdown', 0);
    fire('pointermove', 2 * COL_STEP);
    fire('pointerup', 2 * COL_STEP);
    await tick();
    expect(onMoved).toHaveBeenCalledTimes(1);
  });

  it('treats a press that moves less than the activation distance as a tap', async () => {
    const onMoved = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { onMoved } } });
    const el = item(container);
    const fire = (type: string, x: number): void => {
      const event = new MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: 0 });
      Object.defineProperty(event, 'pointerId', { value: 1 });
      el.dispatchEvent(event);
    };
    fire('pointerdown', 0);
    fire('pointermove', 2);
    fire('pointerup', 2);
    await tick();
    expect(onMoved).not.toHaveBeenCalled();
    expect(placeholder(container)).toBeNull();
  });

  it('does not start a drag from an ignored element', async () => {
    const onMoved = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { onMoved, dragIgnoreFrom: '.kdl-grid-item' } } });
    const el = item(container);
    const fire = (type: string, x: number): void => {
      const event = new MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: 0 });
      Object.defineProperty(event, 'pointerId', { value: 1 });
      el.dispatchEvent(event);
    };
    fire('pointerdown', 0);
    fire('pointermove', 2 * COL_STEP);
    fire('pointerup', 2 * COL_STEP);
    await tick();
    expect(onMoved).not.toHaveBeenCalled();
  });

  it('removes its pointer listeners when destroyed', async () => {
    const onMoved = vi.fn();
    const { container, unmount } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { onMoved } } });
    const el = item(container);
    unmount();
    const event = new MouseEvent('pointerdown', { bubbles: true, button: 0 });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    el.dispatchEvent(event);
    expect(onMoved).not.toHaveBeenCalled();
  });
});

/** Fires a real pointer sequence on `target`, with the given pointer type, the way a mouse, finger or pen reaches the engine. */
function pointerGesture(target: HTMLElement, pointerType: string, dx: number, dy: number, pointerId = 1): void {
  const fire = (type: string, x: number, y: number): void => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: x, clientY: y });
    Object.defineProperty(event, 'pointerId', { value: pointerId });
    Object.defineProperty(event, 'pointerType', { value: pointerType });
    target.dispatchEvent(event);
  };
  fire('pointerdown', 0, 0);
  fire('pointermove', dx, dy);
  fire('pointerup', dx, dy);
}

describe('GridItem: pointer types and drag handles', () => {
  it.each(['mouse', 'touch', 'pen'])('drags with a %s pointer', async (pointerType) => {
    const onMoved = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { onMoved } } });
    pointerGesture(item(container), pointerType, 2 * COL_STEP, 0);
    await tick();
    expect(onMoved).toHaveBeenCalledTimes(1);
  });

  it.each(['mouse', 'touch', 'pen'])('resizes with a %s pointer', async (pointerType) => {
    const onResized = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { onResized } } });
    pointerGesture(handle(container, 'se') as HTMLElement, pointerType, COL_STEP, ROW_STEP);
    await tick();
    expect(onResized).toHaveBeenCalledTimes(1);
  });

  it('applies a separate activation distance per pointer type', async () => {
    const onMoved = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { onMoved, dragActivationDistance: { touch: 50 } } } });
    // A finger that moves 30px stays under its 50px threshold, so it is a tap.
    pointerGesture(item(container), 'touch', 30, 0);
    await tick();
    expect(onMoved).not.toHaveBeenCalled();
    // A finger that moves past the threshold drags.
    pointerGesture(item(container), 'touch', 2 * COL_STEP, 0, 2);
    await tick();
    expect(onMoved).toHaveBeenCalledTimes(1);
  });

  it('keeps the default threshold for a pointer type the distance leaves unset', async () => {
    const onMoved = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { onMoved, dragActivationDistance: { touch: 50 } } } });
    pointerGesture(item(container), 'mouse', 2 * COL_STEP, 0);
    await tick();
    expect(onMoved).toHaveBeenCalledTimes(1);
  });

  it('starts a drag only from the dragAllowFrom element', async () => {
    const onMoved = vi.fn();
    const { container, getByTestId } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { onMoved, dragAllowFrom: '[data-testid="content-a"]' } } });
    pointerGesture(item(container), 'mouse', 2 * COL_STEP, 0);
    await tick();
    expect(onMoved).not.toHaveBeenCalled();
    pointerGesture(getByTestId('content-a'), 'mouse', 2 * COL_STEP, 0, 2);
    await tick();
    expect(onMoved).toHaveBeenCalledTimes(1);
  });

  it('honours isDraggable and isResizable set on the grid for every item', async () => {
    const onMoved = vi.fn();
    const onResized = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), isDraggable: false, isResizable: false, itemProps: { onMoved, onResized } } });
    pointerGesture(item(container), 'mouse', 2 * COL_STEP, 0);
    await tick();
    expect(onMoved).not.toHaveBeenCalled();
    expect(handle(container, 'se')).toBeNull();
  });

  it.each(['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const)('resizes from the %s handle', async (name) => {
    const onResized = vi.fn();
    const { container } = render(TestGrid, {
      props: { layout: [{ i: 'a', x: 4, y: 2, w: 2, h: 2 }], compactType: ECompactType.NONE, itemProps: { onResized } },
    });
    pointerGesture(handle(container, name) as HTMLElement, 'mouse', COL_STEP, ROW_STEP);
    await tick();
    expect(onResized).toHaveBeenCalledTimes(1);
  });
});

describe('GridItem: resizing', () => {
  it('renders all eight resize handles on a resizable item', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    for(const name of ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const) {
      expect(handle(container, name)).not.toBeNull();
    }
  });

  it('renders only the handles asked for', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { resizeHandles: ['se', 'e'] } } });
    expect(handle(container, 'se')).not.toBeNull();
    expect(handle(container, 'e')).not.toBeNull();
    expect(handle(container, 'n')).toBeNull();
  });

  it('renders no handles for a static or non-resizable item', () => {
    const staticGrid = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true }] } });
    expect(handle(staticGrid.container, 'se')).toBeNull();
    const fixedGrid = render(TestGrid, { props: { layout: layoutOf(), itemProps: { isResizable: false } } });
    expect(handle(fixedGrid.container, 'se')).toBeNull();
  });

  it('grows from the south-east corner', async () => {
    const onChange = vi.fn();
    const { container } = render(BoundGrid, { props: { initial: layoutOf(), onChange } });
    await resize(item(container), { bottom: true, right: true }, COL_STEP, ROW_STEP);
    expect(entry(lastLayout(onChange), 'a')).toMatchObject({ x: 0, y: 0, w: 3, h: 3 });
  });

  it('never shrinks below one cell', async () => {
    const onChange = vi.fn();
    const { container } = render(BoundGrid, { props: { initial: layoutOf(), onChange } });
    await resize(item(container), { bottom: true, right: true }, -10 * COL_STEP, -10 * ROW_STEP);
    expect(entry(lastLayout(onChange), 'a')).toMatchObject({ w: 1, h: 1 });
  });

  it('moves the item when the west edge is dragged', async () => {
    const onChange = vi.fn();
    const { container } = render(BoundGrid, { props: { initial: [{ i: 'a', x: 4, y: 0, w: 2, h: 2 }], onChange } });
    await resize(item(container), { left: true }, -COL_STEP, 0);
    expect(entry(lastLayout(onChange), 'a')).toMatchObject({ x: 3, w: 3 });
  });

  it('moves the item when the north edge is dragged', async () => {
    const onChange = vi.fn();
    // With compaction off the item stays on row 2 (otherwise it would float up to row 0, leaving nothing above to grow into).
    const { container } = render(TestGrid, {
      props: { layout: [{ i: 'a', x: 0, y: 2, w: 2, h: 2 }], compactType: ECompactType.NONE, onLayoutUpdated: onChange },
    });
    await resize(item(container), { top: true }, 0, -ROW_STEP);
    expect(entry(lastLayout(onChange), 'a')).toMatchObject({ y: 1, h: 3 });
  });

  it('respects minW and maxW', async () => {
    const onChange = vi.fn();
    const layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 2, h: 2, minW: 2, maxW: 3 }];
    const { container } = render(BoundGrid, { props: { initial: layout, onChange } });
    await resize(item(container), { right: true }, 5 * COL_STEP, 0);
    expect(entry(lastLayout(onChange), 'a').w).toBe(3);
    await resize(item(container), { right: true }, -5 * COL_STEP, 0);
    expect(entry(lastLayout(onChange), 'a').w).toBe(2);
  });

  it('shows the placeholder while resizing', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    await resize(item(container), { bottom: true, right: true }, COL_STEP, ROW_STEP, { end: false });
    expect(placeholder(container)).not.toBeNull();
  });

  it('reports the resize to the item callbacks', async () => {
    const onResized = vi.fn();
    const onResize = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { onResized, onResize } } });
    await resize(item(container), { bottom: true, right: true }, COL_STEP, 0);
    expect(onResize).toHaveBeenCalled();
    expect(onResized).toHaveBeenCalledTimes(1);
  });

  it('is not a resize when the pointer comes back to the starting size', async () => {
    const onResized = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { onResized } } });
    await resize(item(container), { bottom: true, right: true }, 5, 5);
    expect(onResized).not.toHaveBeenCalled();
  });

  it('starts a resize from a real pointer press on a handle without starting a drag', async () => {
    const onResized = vi.fn();
    const onMoved = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { onResized, onMoved } } });
    const target = handle(container, 'se') as HTMLElement;
    const fire = (type: string, x: number, y: number): void => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: x, clientY: y });
      Object.defineProperty(event, 'pointerId', { value: 2 });
      target.dispatchEvent(event);
    };
    fire('pointerdown', 0, 0);
    fire('pointermove', COL_STEP, ROW_STEP);
    fire('pointerup', COL_STEP, ROW_STEP);
    await tick();
    expect(onResized).toHaveBeenCalledTimes(1);
    expect(onMoved).not.toHaveBeenCalled();
  });

  it('does not start a resize from an ignored element', async () => {
    const onResized = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { onResized, resizeIgnoreFrom: '[data-kdl-resize-handle]' } } });
    const target = handle(container, 'se') as HTMLElement;
    const fire = (type: string, x: number, y: number): void => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: x, clientY: y });
      Object.defineProperty(event, 'pointerId', { value: 2 });
      target.dispatchEvent(event);
    };
    fire('pointerdown', 0, 0);
    fire('pointermove', COL_STEP, ROW_STEP);
    fire('pointerup', COL_STEP, ROW_STEP);
    await tick();
    expect(onResized).not.toHaveBeenCalled();
  });
});
