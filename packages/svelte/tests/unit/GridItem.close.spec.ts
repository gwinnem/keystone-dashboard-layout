/**
 * Unit tests for the GridItem close button and the item removal callback.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import type { TLayout } from 'keystone-dashboard-layout-core';
import TestGrid from '../fixtures/TestGrid.svelte';

const layoutOf = (): TLayout => [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }];
const closeButton = (container: HTMLElement, id = 'a'): HTMLButtonElement | null =>
  container.querySelector<HTMLButtonElement>(`[data-grid-item-id="${id}"] [data-kdl-close-button]`);

beforeEach(() => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1210);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('showCloseButton', () => {
  it('renders no close button by default', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    expect(closeButton(container)).toBeNull();
  });

  it('renders a close button with an accessible name on every item when the grid asks for it', () => {
    const layout: TLayout = [
      { i: 'a', x: 0, y: 0, w: 2, h: 2 },
      { i: 'b', x: 2, y: 0, w: 2, h: 2 },
    ];
    const { container } = render(TestGrid, { props: { layout, showCloseButton: true } });
    for(const id of ['a', 'b']) {
      const button = closeButton(container, id);
      expect(button).not.toBeNull();
      expect(button?.type).toBe('button');
      expect(button?.classList.contains('kdl-btn-close')).toBe(true);
      expect(button?.textContent?.trim()).toBe('Close');
    }
  });

  it('reports the item id to onRemoveItem when pressed, and leaves the item in the layout', async () => {
    const onRemoveItem = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), showCloseButton: true, itemProps: { onRemoveItem } } });
    await fireEvent.click(closeButton(container) as HTMLElement);
    expect(onRemoveItem).toHaveBeenCalledTimes(1);
    expect(onRemoveItem).toHaveBeenCalledWith('a');
    expect(container.querySelector('[data-grid-item-id="a"]')).not.toBeNull();
  });

  it('reports a numeric id unchanged', async () => {
    const onRemoveItem = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 7, x: 0, y: 0, w: 2, h: 2 }], showCloseButton: true, itemProps: { onRemoveItem } } });
    await fireEvent.click(closeButton(container, '7') as HTMLElement);
    expect(onRemoveItem).toHaveBeenCalledWith(7);
  });

  it('works without a callback', async () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), showCloseButton: true } });
    await expect(fireEvent.click(closeButton(container) as HTMLElement)).resolves.toBeDefined();
  });

  it('is not a selection click', async () => {
    const onSelectionChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layoutOf(), showCloseButton: true, multiSelect: true, onSelectionChanged } });
    await fireEvent.click(closeButton(container) as HTMLElement);
    expect(onSelectionChanged).not.toHaveBeenCalled();
  });

  it('lets an item hide the button of a grid that shows it', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), showCloseButton: true, itemProps: { showCloseButton: false } } });
    expect(closeButton(container)).toBeNull();
  });

  it('lets an item show the button of a grid that hides it', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), showCloseButton: false, itemProps: { showCloseButton: true } } });
    expect(closeButton(container)).not.toBeNull();
  });

  it('follows a prop that changes while mounted', async () => {
    const { container, rerender } = render(TestGrid, { props: { layout: layoutOf(), showCloseButton: false } });
    expect(closeButton(container)).toBeNull();
    await rerender({ layout: layoutOf(), showCloseButton: true });
    expect(closeButton(container)).not.toBeNull();
    await rerender({ layout: layoutOf(), showCloseButton: false });
    expect(closeButton(container)).toBeNull();
  });

  it('is not shown on a static item, whether the layout entry or the prop makes it static', () => {
    const byEntry = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true }], showCloseButton: true } });
    expect(closeButton(byEntry.container)).toBeNull();
    const byProp = render(TestGrid, { props: { layout: layoutOf(), showCloseButton: true, itemProps: { isStatic: true } } });
    expect(closeButton(byProp.container)).toBeNull();
  });

  it('lets the prop make a static entry non-static again', () => {
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true }], showCloseButton: true, itemProps: { isStatic: false } } });
    expect(closeButton(container)).not.toBeNull();
  });

  it('is not shown while edit mode is off', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), showCloseButton: true, enableEditMode: false } });
    expect(closeButton(container)).toBeNull();
  });

  it('is shown on an item whose own entry switches edit mode back on', () => {
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2, enableEditMode: true }], showCloseButton: true, enableEditMode: false } });
    expect(closeButton(container)).not.toBeNull();
  });

  it('is hidden on an item whose own entry switches edit mode off', () => {
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2, enableEditMode: false }], showCloseButton: true } });
    expect(closeButton(container)).toBeNull();
  });

  it('takes its label from the grid ariaLabels', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), showCloseButton: true, ariaLabels: { closeButton: 'Lukk' } } });
    expect(closeButton(container)?.textContent?.trim()).toBe('Lukk');
  });

  it('comes before the maximize button when both show', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), showCloseButton: true, showMaximizeButton: true } });
    const buttons = [...container.querySelectorAll('[data-grid-item-id="a"] > button')].map(b => b.className);
    expect(buttons).toEqual(['kdl-btn-close', 'kdl-btn-maximize']);
  });
});
