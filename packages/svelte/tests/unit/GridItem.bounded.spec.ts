/**
 * Unit tests for GridItem drag behaviour when the grid keeps items inside its bounds.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tick } from 'svelte';
import { render } from '@testing-library/svelte';
import type { INativeDragEvent, TLayout } from 'keystone-dashboard-layout-core';
import TestGrid from '../fixtures/TestGrid.svelte';

/** Container width the grid measures here: 12 columns, 10px margin, so a column step is 100px and a row step 160px. */
const WIDTH = 1210;
const COL_STEP = 100;
const ROW_STEP = 160;
/** The pixel width of a two-column item in that grid: 2 * 90 + 10. */
const ITEM_WIDTH = 190;

type TDragHandler = (event: Pick<INativeDragEvent, 'type' | 'clientX' | 'clientY'> & Partial<INativeDragEvent>) => void;

const layoutOf = (): TLayout => [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }];
const item = (container: HTMLElement): HTMLElement => container.querySelector<HTMLElement>('[data-grid-item-id="a"]') as HTMLElement;

/** Starts a drag and moves the pointer by `dx`, `dy`, leaving the gesture running so the item's live position can be read. */
async function dragTo(el: HTMLElement, dx: number, dy: number): Promise<void> {
  const send = (el as unknown as { __nativeDragHandler: TDragHandler }).__nativeDragHandler;
  send({ type: 'dragstart', clientX: 0, clientY: 0 });
  await tick();
  send({ type: 'dragmove', clientX: dx, clientY: dy });
  await tick();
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

describe('isBounded', () => {
  it('lets a drag follow the pointer past the grid edges by default', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    await dragTo(item(container), 40 * COL_STEP, -5 * ROW_STEP);
    expect(position(item(container))).toEqual({ x: 4010, y: -790 });
  });

  it('stops a drag at the right and top edges when the grid is bounded', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), isBounded: true } });
    await dragTo(item(container), 40 * COL_STEP, -5 * ROW_STEP);
    expect(position(item(container))).toEqual({ x: WIDTH - ITEM_WIDTH, y: 0 });
  });

  it('stops a drag at the left and bottom edges when the grid is bounded', async () => {
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 4, y: 0, w: 2, h: 2 }], isBounded: true } });
    await dragTo(item(container), -40 * COL_STEP, 40 * ROW_STEP);
    const { x, y } = position(item(container));
    expect(x).toBe(0);
    // The grid is as tall as its two rows plus the margins (2 * 160 + 10 = 330) and the item is 310 tall, so it can sit at most 20px down.
    expect(y).toBe(20);
  });

  it('keeps a drag that stays inside the edges exactly where the pointer put it', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), isBounded: true } });
    await dragTo(item(container), 3 * COL_STEP, 0);
    expect(position(item(container))).toEqual({ x: 10 + 3 * COL_STEP, y: 10 });
  });

  it('lets one item opt out of a bounded grid', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), isBounded: true, itemProps: { isBounded: false } } });
    await dragTo(item(container), 40 * COL_STEP, 0);
    expect(position(item(container)).x).toBe(4010);
  });

  it('lets one item opt in on an unbounded grid', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), isBounded: false, itemProps: { isBounded: true } } });
    await dragTo(item(container), 40 * COL_STEP, 0);
    expect(position(item(container)).x).toBe(WIDTH - ITEM_WIDTH);
  });

  it('bounds a mirrored grid on the right-hand anchor as well', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), isBounded: true, isMirrored: true } });
    // In a mirrored grid the item is anchored on the right, so a pointer moved far to the left carries it to the left edge.
    await dragTo(item(container), -40 * COL_STEP, 0);
    expect(Math.abs(position(item(container)).x)).toBe(WIDTH - ITEM_WIDTH);
    await tick();
  });

  it('follows a prop that changes while the grid is mounted', async () => {
    const { container, rerender } = render(TestGrid, { props: { layout: layoutOf(), isBounded: false } });
    await rerender({ layout: layoutOf(), isBounded: true });
    await dragTo(item(container), 40 * COL_STEP, 0);
    expect(position(item(container)).x).toBe(WIDTH - ITEM_WIDTH);
  });
});
