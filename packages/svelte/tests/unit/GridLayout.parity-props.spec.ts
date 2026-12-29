/**
 * Unit tests for the GridLayout props added for parity with the Vue package.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tick } from 'svelte';
import { render } from '@testing-library/svelte';
import type { ICompactor, INativeDragEvent, TLayout } from 'keystone-dashboard-layout-core';
import type { IGridLayoutApi } from '../../src/components/Grid/grid-layout-api.interface';
import MethodGrid from '../fixtures/MethodGrid.svelte';
import TestGrid from '../fixtures/TestGrid.svelte';

/** A column step is 100px in this 12 column, 1210px wide grid; the item is 190px wide. */
const WIDTH = 1210;
const COL_STEP = 100;

type TDragHandler = (event: Pick<INativeDragEvent, 'type' | 'clientX' | 'clientY'> & Partial<INativeDragEvent>) => void;

const layoutOf = (): TLayout => [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }];
const item = (container: HTMLElement, id = 'a'): HTMLElement => container.querySelector<HTMLElement>(`[data-grid-item-id="${id}"]`) as HTMLElement;

/** Starts a drag and moves the pointer by `dx`, `dy`, leaving the gesture running. */
async function dragTo(el: HTMLElement, dx: number, dy: number, { end = false }: { end?: boolean } = {}): Promise<void> {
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

/** The horizontal and vertical offsets the item is drawn at, read from its transform. */
function position(el: HTMLElement): { x: number; y: number } {
  const match = /translate3d\(\s*(-?\d+(?:\.\d+)?)px,\s*(-?\d+(?:\.\d+)?)px/.exec(el.style.transform);
  if(!match) {
    throw new Error(`No translate3d in "${el.style.transform}"`);
  }
  return { x: Number(match[1]), y: Number(match[2]) };
}

beforeEach(() => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(WIDTH);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('transformScale', () => {
  it('moves one pixel per pixel of pointer travel at the default scale', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    await dragTo(item(container), 200, 0);
    expect(position(item(container))).toEqual({ x: 210, y: 10 });
  });

  it('divides the pointer travel by the scale of a magnified grid', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), transformScale: 2 } });
    await dragTo(item(container), 200, 100);
    expect(position(item(container))).toEqual({ x: 110, y: 60 });
  });

  it('multiplies the pointer travel for a shrunken grid', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), transformScale: 0.5 } });
    await dragTo(item(container), 100, 0);
    expect(position(item(container)).x).toBe(210);
  });

  it.each([0, -2, Number.NaN, Number.POSITIVE_INFINITY])('ignores the unusable scale %s', async (scale) => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), transformScale: scale } });
    await dragTo(item(container), 200, 0);
    expect(position(item(container)).x).toBe(210);
  });

  it('scales a resize as well', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), transformScale: 2 } });
    const el = item(container);
    const send = (el as unknown as { __nativeResizeHandler: (event: unknown) => void }).__nativeResizeHandler;
    const edges = { top: false, right: true, bottom: false, left: false };
    send({ type: 'resizestart', clientX: 0, clientY: 0, edges });
    await tick();
    send({ type: 'resizemove', clientX: 100, clientY: 0, edges });
    await tick();
    expect(parseFloat(el.style.width)).toBe(190 + 50);
  });

  it('follows a prop that changes while the grid is mounted', async () => {
    const { container, rerender } = render(TestGrid, { props: { layout: layoutOf(), transformScale: 1 } });
    await rerender({ layout: layoutOf(), transformScale: 4 });
    await dragTo(item(container), 400, 0);
    expect(position(item(container)).x).toBe(110);
  });
});

describe('restoreOnDrag', () => {
  /** A compactor that changes nothing and records every call. */
  function recordingCompactor(): ICompactor & { compact: ReturnType<typeof vi.fn> } {
    return { compact: vi.fn((layout: TLayout) => layout) } as unknown as ICompactor & { compact: ReturnType<typeof vi.fn> };
  }
  const twoItems = (): TLayout => [
    { i: 'a', x: 0, y: 0, w: 2, h: 2 },
    { i: 'b', x: 4, y: 3, w: 2, h: 2 },
  ];

  it('gives the compaction no starting positions by default', async () => {
    const compactor = recordingCompactor();
    const { container } = render(TestGrid, { props: { layout: twoItems(), compactor } });
    compactor.compact.mockClear();
    await dragTo(item(container), 5 * COL_STEP, 0);
    const calls = compactor.compact.mock.calls.filter(call => call[2]?.minPositions !== undefined);
    expect(calls).toHaveLength(0);
  });

  it('gives the compaction where every item stood when the drag began', async () => {
    const compactor = recordingCompactor();
    const { container } = render(TestGrid, { props: { layout: twoItems(), compactor, restoreOnDrag: true } });
    compactor.compact.mockClear();
    await dragTo(item(container), 5 * COL_STEP, 0);
    const withFloor = compactor.compact.mock.calls.find(call => call[2]?.minPositions !== undefined);
    expect(withFloor?.[2].minPositions).toEqual({ a: { x: 0, y: 0 }, b: { x: 4, y: 3 } });
  });

  it('keeps the other items where they stood while the dragged item is away, in the grid itself', async () => {
    const stack = (): TLayout => [
      { i: 'a', x: 0, y: 0, w: 2, h: 2 },
      { i: 'b', x: 0, y: 2, w: 2, h: 2 },
    ];
    // `b` starts on row 2, which is 330px down (two row steps of 160px, plus the 10px margin).
    const held = render(TestGrid, { props: { layout: stack(), restoreOnDrag: true } });
    await dragTo(item(held.container, 'a'), 5 * COL_STEP, 0);
    expect(position(item(held.container, 'b')).y).toBe(330);
    held.unmount();
    // Without the prop the compaction lifts it into the gap.
    const free = render(TestGrid, { props: { layout: stack() } });
    await dragTo(item(free.container, 'a'), 5 * COL_STEP, 0);
    expect(position(item(free.container, 'b')).y).toBe(10);
  });

  it('forgets the starting positions once the drag has ended', async () => {
    const compactor = recordingCompactor();
    const { container } = render(TestGrid, { props: { layout: twoItems(), compactor, restoreOnDrag: true } });
    await dragTo(item(container), 5 * COL_STEP, 0, { end: true });
    compactor.compact.mockClear();
    await dragTo(item(container), 6 * COL_STEP, 0);
    const [first] = compactor.compact.mock.calls.filter(call => call[2]?.minPositions !== undefined);
    // The second drag starts from where the first one left the item, not from the old positions.
    expect(first?.[2].minPositions.a.x).not.toBe(0);
  });
});

describe('scrollToItem and focusItem', () => {
  /** Renders a grid and returns its bound methods, which the fixture hands over once it is mounted. */
  async function renderWithApi(layout: TLayout = layoutOf()): Promise<{ container: HTMLElement; api: IGridLayoutApi; unmount: () => void }> {
    let api: IGridLayoutApi | undefined;
    const { container, unmount } = render(MethodGrid, { props: { initial: layout, onReady: (instance: IGridLayoutApi) => { api = instance; } } });
    await tick();
    return { container, api: api as IGridLayoutApi, unmount };
  }

  it('scrolls the item into view, moving the least distance needed', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const { api, container } = await renderWithApi();
    await api.scrollToItem('a');
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    expect(scrollIntoView.mock.contexts[0]).toBe(item(container));
  });

  it('does nothing for an id no item has', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const { api } = await renderWithApi();
    await expect(api.scrollToItem('missing')).resolves.toBeUndefined();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('finds an item by a numeric id', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const { api } = await renderWithApi([{ i: 7, x: 0, y: 0, w: 2, h: 2 }]);
    await api.scrollToItem(7);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('moves keyboard focus to the item', async () => {
    const { api, container } = await renderWithApi();
    await api.focusItem('a');
    expect(document.activeElement).toBe(item(container));
  });

  it('leaves the focus alone for an id no item has', async () => {
    const { api } = await renderWithApi();
    const before = document.activeElement;
    await api.focusItem('missing');
    expect(document.activeElement).toBe(before);
  });

  it('does nothing once the grid is destroyed', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const { api, unmount } = await renderWithApi();
    unmount();
    await api.scrollToItem('a');
    await api.focusItem('a');
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
