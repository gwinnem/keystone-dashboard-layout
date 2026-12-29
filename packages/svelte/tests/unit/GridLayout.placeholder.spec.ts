/**
 * Unit tests for the drop placeholder rendered by GridLayout during a drag.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tick } from 'svelte';
import { render } from '@testing-library/svelte';
import type { INativeDragEvent, TLayout } from 'keystone-dashboard-layout-core';
import PlaceholderGrid from '../fixtures/PlaceholderGrid.svelte';
import TestGrid from '../fixtures/TestGrid.svelte';

/**
 * The placeholder of a drag: the default element, and the one a consumer's `placeholder` snippet draws in its place. The grid is 1210px
 * wide with 12 columns and a 10px margin, so one column step is 100px.
 */

const WIDTH = 1210;
const COL_STEP = 100;

type TDragHandler = (event: Pick<INativeDragEvent, 'type' | 'clientX' | 'clientY'> & Partial<INativeDragEvent>) => void;

const layoutOf = (): TLayout => [
  { i: 'a', x: 0, y: 0, w: 2, h: 2 },
  { i: 'b', x: 6, y: 0, w: 2, h: 2 },
];
const item = (container: HTMLElement, id = 'a'): HTMLElement => container.querySelector<HTMLElement>(`[data-grid-item-id="${id}"]`) as HTMLElement;
const dragHandler = (el: HTMLElement): TDragHandler => (el as unknown as { __nativeDragHandler: TDragHandler }).__nativeDragHandler;

/** Starts a drag on `el` and moves the pointer; `end` also releases it. */
async function drag(el: HTMLElement, dx: number, { end = false }: { end?: boolean } = {}): Promise<void> {
  const send = dragHandler(el);
  send({ type: 'dragstart', clientX: 0, clientY: 0 });
  await tick();
  send({ type: 'dragmove', clientX: dx, clientY: 0 });
  await tick();
  if(end) {
    send({ type: 'dragend', clientX: dx, clientY: 0 });
    await tick();
  }
}

beforeEach(() => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(WIDTH);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the default placeholder', () => {
  it('is drawn while an item is dragged and removed when it is dropped', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    expect(container.querySelector('[data-kdl-placeholder]')).toBeNull();
    await drag(item(container), COL_STEP);
    const placeholder = container.querySelector('[data-kdl-placeholder]') as HTMLElement;
    expect(placeholder.classList.contains('kdl-grid-placeholder')).toBe(true);
    expect(placeholder.getAttribute('aria-hidden')).toBe('true');
    dragHandler(item(container))({ type: 'dragend', clientX: COL_STEP, clientY: 0 });
    await tick();
    expect(container.querySelector('[data-kdl-placeholder]')).toBeNull();
  });
});

describe('a custom placeholder snippet', () => {
  it('draws nothing while no gesture runs', () => {
    const { queryByTestId, container } = render(PlaceholderGrid, { props: { layout: layoutOf() } });
    expect(queryByTestId('custom-placeholder')).toBeNull();
    expect(container.querySelector('[data-kdl-placeholder]')).toBeNull();
  });

  it('replaces the default placeholder during a drag, and is told which item is moving', async () => {
    const { container, getByTestId } = render(PlaceholderGrid, { props: { layout: layoutOf() } });
    await drag(item(container, 'b'), -COL_STEP);
    const custom = getByTestId('custom-placeholder');
    expect(custom.dataset.target).toBe('b');
    expect(custom.textContent).toBe('drop b');
    expect(container.querySelectorAll('[data-kdl-placeholder]')).toHaveLength(1);
    expect(container.querySelector('.kdl-grid-placeholder')).toBeNull();
  });

  it('sits in the wrapper that is placed at the target cell and hidden from assistive technology', async () => {
    const { container, getByTestId } = render(PlaceholderGrid, { props: { layout: layoutOf() } });
    await drag(item(container), 2 * COL_STEP);
    const wrapper = getByTestId('custom-placeholder').parentElement as HTMLElement;
    expect(wrapper.classList.contains('kdl-grid-placeholder-wrapper')).toBe(true);
    expect(wrapper.hasAttribute('data-kdl-placeholder')).toBe(true);
    expect(wrapper.getAttribute('aria-hidden')).toBe('true');
    expect(wrapper.getAttribute('style')).toMatch(/width|transform|left/);
  });

  it('is removed when the item is dropped', async () => {
    const { container, queryByTestId } = render(PlaceholderGrid, { props: { layout: layoutOf() } });
    await drag(item(container), COL_STEP, { end: true });
    expect(queryByTestId('custom-placeholder')).toBeNull();
    expect(container.querySelector('[data-kdl-placeholder]')).toBeNull();
  });
});
