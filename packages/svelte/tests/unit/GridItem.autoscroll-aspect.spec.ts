/**
 * Unit tests for GridItem auto-scroll while dragging and for the aspect-ratio constraint while resizing.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tick } from 'svelte';
import { render } from '@testing-library/svelte';
import type { INativeDragEvent, INativeResizeEvent, TLayout } from 'keystone-dashboard-layout-core';
import TestGrid from '../fixtures/TestGrid.svelte';

/** The auto-scroll engine is replaced by one spy set shared by every item, so a gesture's calls can be counted. */
const scroll = vi.hoisted(() => ({ start: vi.fn(), update: vi.fn(), stop: vi.fn() }));

vi.mock('keystone-dashboard-layout-core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('keystone-dashboard-layout-core')>();
  return { ...actual, createNativeAutoScroll: () => scroll };
});

/** 12 columns in 1210px: a column step is 100px. A 2 by 2 item is 190px wide and 310px tall, so its ratio is 190 / 310. */
const WIDTH = 1210;
const ITEM_WIDTH = 190;
const ITEM_HEIGHT = 310;

type TDragHandler = (event: Pick<INativeDragEvent, 'type' | 'clientX' | 'clientY'> & Partial<INativeDragEvent>) => void;
type TResizeHandler = (event: Pick<INativeResizeEvent, 'type' | 'clientX' | 'clientY' | 'edges'> & Partial<INativeResizeEvent>) => void;

const layoutOf = (): TLayout => [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }];
const item = (container: HTMLElement): HTMLElement => container.querySelector<HTMLElement>('[data-grid-item-id="a"]') as HTMLElement;

/** Sends one drag event and lets Svelte settle. */
async function sendDrag(el: HTMLElement, type: INativeDragEvent['type'], clientX: number, clientY: number): Promise<void> {
  (el as unknown as { __nativeDragHandler: TDragHandler }).__nativeDragHandler({ type, clientX, clientY });
  await tick();
}

/** Sends one resize event from the edges `edges` and lets Svelte settle. */
async function sendResize(el: HTMLElement, type: INativeResizeEvent['type'], edges: Partial<INativeResizeEvent['edges']>, clientX: number, clientY: number): Promise<void> {
  const full = { top: false, right: false, bottom: false, left: false, ...edges };
  (el as unknown as { __nativeResizeHandler: TResizeHandler }).__nativeResizeHandler({ type, clientX, clientY, edges: full });
  await tick();
}

/** The pixel size the item is drawn at. */
const size = (el: HTMLElement): { width: number; height: number } => ({ width: parseFloat(el.style.width), height: parseFloat(el.style.height) });

beforeEach(() => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(WIDTH);
  scroll.start.mockClear();
  scroll.update.mockClear();
  scroll.stop.mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('autoScroll', () => {
  it('does not start scrolling by default', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    await sendDrag(item(container), 'dragstart', 0, 0);
    await sendDrag(item(container), 'dragmove', 30, 30);
    expect(scroll.start).not.toHaveBeenCalled();
    expect(scroll.update).not.toHaveBeenCalled();
  });

  it('starts on drag start, follows the pointer and stops on drag end', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), autoScroll: true } });
    const el = item(container);
    await sendDrag(el, 'dragstart', 0, 0);
    expect(scroll.start).toHaveBeenCalledTimes(1);
    expect(scroll.start).toHaveBeenCalledWith(el);
    await sendDrag(el, 'dragmove', 30, 40);
    expect(scroll.update).toHaveBeenLastCalledWith(30, 40);
    expect(scroll.stop).not.toHaveBeenCalled();
    await sendDrag(el, 'dragend', 30, 40);
    expect(scroll.stop).toHaveBeenCalledTimes(1);
  });

  it('starts on resize start, follows the pointer and stops on resize end', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), autoScroll: true } });
    const el = item(container);
    await sendResize(el, 'resizestart', { right: true }, 0, 0);
    expect(scroll.start).toHaveBeenCalledWith(el);
    await sendResize(el, 'resizemove', { right: true }, 50, 60);
    expect(scroll.update).toHaveBeenLastCalledWith(50, 60);
    await sendResize(el, 'resizeend', { right: true }, 50, 60);
    expect(scroll.stop).toHaveBeenCalledTimes(1);
  });

  it('updates once per move', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), autoScroll: true } });
    const el = item(container);
    await sendDrag(el, 'dragstart', 0, 0);
    await sendDrag(el, 'dragmove', 5, 5);
    await sendDrag(el, 'dragmove', 9, 11);
    expect(scroll.update).toHaveBeenCalledTimes(2);
  });

  it('lets one item opt out of a grid that scrolls', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), autoScroll: true, itemProps: { autoScroll: false } } });
    await sendDrag(item(container), 'dragstart', 0, 0);
    await sendDrag(item(container), 'dragmove', 30, 30);
    expect(scroll.start).not.toHaveBeenCalled();
    expect(scroll.update).not.toHaveBeenCalled();
  });

  it('lets one item opt in on a grid that does not scroll', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), autoScroll: false, itemProps: { autoScroll: true } } });
    await sendDrag(item(container), 'dragstart', 0, 0);
    expect(scroll.start).toHaveBeenCalledTimes(1);
  });

  it('follows a prop that changes while the grid is mounted', async () => {
    const { container, rerender } = render(TestGrid, { props: { layout: layoutOf(), autoScroll: false } });
    await rerender({ layout: layoutOf(), autoScroll: true });
    await sendDrag(item(container), 'dragstart', 0, 0);
    expect(scroll.start).toHaveBeenCalledTimes(1);
  });

  it('stops when the item is destroyed in the middle of a gesture', async () => {
    const { container, unmount } = render(TestGrid, { props: { layout: layoutOf(), autoScroll: true } });
    await sendDrag(item(container), 'dragstart', 0, 0);
    unmount();
    expect(scroll.stop).toHaveBeenCalled();
  });
});

describe('preserveAspectRatio', () => {
  it('lets the size follow the pointer freely by default', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    const el = item(container);
    await sendResize(el, 'resizestart', { right: true }, 0, 0);
    await sendResize(el, 'resizemove', { right: true }, 100, 0);
    expect(size(el)).toEqual({ width: ITEM_WIDTH + 100, height: ITEM_HEIGHT });
  });

  it('derives the height from the width when the right edge is dragged', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), preserveAspectRatio: true } });
    const el = item(container);
    await sendResize(el, 'resizestart', { right: true }, 0, 0);
    await sendResize(el, 'resizemove', { right: true }, 100, 0);
    const { width, height } = size(el);
    expect(width).toBe(ITEM_WIDTH + 100);
    expect(height).toBeCloseTo((width * ITEM_HEIGHT) / ITEM_WIDTH, 1);
  });

  it('derives the width from the height when the bottom edge is dragged', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), preserveAspectRatio: true } });
    const el = item(container);
    await sendResize(el, 'resizestart', { bottom: true }, 0, 0);
    await sendResize(el, 'resizemove', { bottom: true }, 0, 100);
    const { width, height } = size(el);
    expect(height).toBe(ITEM_HEIGHT + 100);
    expect(width).toBeCloseTo((height * ITEM_WIDTH) / ITEM_HEIGHT, 1);
  });

  it('lets the width drive a corner', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), preserveAspectRatio: true } });
    const el = item(container);
    await sendResize(el, 'resizestart', { right: true, bottom: true }, 0, 0);
    await sendResize(el, 'resizemove', { right: true, bottom: true }, 100, 5);
    const { width, height } = size(el);
    expect(width).toBe(ITEM_WIDTH + 100);
    expect(height).toBeCloseTo((width * ITEM_HEIGHT) / ITEM_WIDTH, 1);
  });

  it('keeps the ratio the item had when the resize began, not the layout units', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), preserveAspectRatio: true } });
    const el = item(container);
    await sendResize(el, 'resizestart', { right: true }, 0, 0);
    await sendResize(el, 'resizemove', { right: true }, -50, 0);
    const { width, height } = size(el);
    expect(width).toBe(ITEM_WIDTH - 50);
    expect(width / height).toBeCloseTo(ITEM_WIDTH / ITEM_HEIGHT, 3);
  });

  it('lets one item opt out of a grid that keeps the ratio', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), preserveAspectRatio: true, itemProps: { preserveAspectRatio: false } } });
    const el = item(container);
    await sendResize(el, 'resizestart', { right: true }, 0, 0);
    await sendResize(el, 'resizemove', { right: true }, 100, 0);
    expect(size(el)).toEqual({ width: ITEM_WIDTH + 100, height: ITEM_HEIGHT });
  });

  it('lets one item opt in on a grid that does not keep the ratio', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), preserveAspectRatio: false, itemProps: { preserveAspectRatio: true } } });
    const el = item(container);
    await sendResize(el, 'resizestart', { right: true }, 0, 0);
    await sendResize(el, 'resizemove', { right: true }, 100, 0);
    expect(size(el).height).not.toBe(ITEM_HEIGHT);
  });

  it('follows a prop that changes while the grid is mounted', async () => {
    const { container, rerender } = render(TestGrid, { props: { layout: layoutOf(), preserveAspectRatio: false } });
    await rerender({ layout: layoutOf(), preserveAspectRatio: true });
    const el = item(container);
    await sendResize(el, 'resizestart', { right: true }, 0, 0);
    await sendResize(el, 'resizemove', { right: true }, 100, 0);
    expect(size(el).height).not.toBe(ITEM_HEIGHT);
  });
});
