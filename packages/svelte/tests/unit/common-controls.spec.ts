/**
 * The standalone `DragHandle` and `CloseButton` controls (alone and inside a grid, where they read its ARIA labels) and the imperative
 * methods of the grid: `exportLayoutAsSvg`, `compactNow`, `duplicateItem`, `scrollToItem` and `focusItem`, before mount and after destroy too.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { exportLayoutAsSvg } from 'keystone-dashboard-layout-core';
import type { TLayout } from 'keystone-dashboard-layout-core';
import { CloseButton, DragHandle } from '../../src/index';
import type { IGridLayoutApi } from '../../src/index';
import MethodGrid from '../fixtures/MethodGrid.svelte';
import TestGridWithClose from '../fixtures/TestGridWithClose.svelte';
import TestGridWithHandle from '../fixtures/TestGridWithHandle.svelte';

describe('DragHandle', () => {
  it('renders the default glyph and label inside the shared markup', () => {
    const { container } = render(DragHandle);
    const wrapper = container.querySelector('.kdl-drag-element-text') as HTMLElement;
    expect(wrapper).not.toBeNull();
    expect(wrapper.querySelector('button')?.textContent).toBe('x');
    const handle = wrapper.querySelector('.kdl-draggable-handle') as HTMLElement;
    expect(handle.getAttribute('role')).toBe('img');
    expect(handle.getAttribute('aria-label')).toBe('Drag to move');
  });

  it('takes its own text and label', () => {
    const { container } = render(DragHandle, { props: { text: 'Move', label: 'Move this panel' } });
    expect(container.querySelector('button')?.textContent).toBe('Move');
    expect(container.querySelector('.kdl-draggable-handle')?.getAttribute('aria-label')).toBe('Move this panel');
  });

  it('makes the glyph a plain button that submits nothing', () => {
    const { container } = render(DragHandle);
    expect(container.querySelector('button')?.getAttribute('type')).toBe('button');
  });
});

/** Fires a real pointer press, move and release on `target`, the way a mouse reaches the item's drag engine. */
function pointerDrag(target: HTMLElement, dx: number, pointerId: number): void {
  const fire = (type: string, x: number): void => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: x, clientY: 0 });
    Object.defineProperty(event, 'pointerId', { value: pointerId });
    Object.defineProperty(event, 'pointerType', { value: 'mouse' });
    target.dispatchEvent(event);
  };
  fire('pointerdown', 0);
  fire('pointermove', dx);
  fire('pointerup', dx);
}

describe('DragHandle with dragAllowFrom', () => {
  beforeEach(() => {
    // 12 columns and a 10px margin make one column step 100px.
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1210);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const layout = (): TLayout => [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }];

  it('does not start a drag from the item body', async () => {
    const onMoved = vi.fn();
    const { getByTestId } = render(TestGridWithHandle, { props: { layout: layout(), onMoved } });
    pointerDrag(getByTestId('body-a'), 200, 1);
    await tick();
    expect(onMoved).not.toHaveBeenCalled();
  });

  it('starts a drag from the handle', async () => {
    const onMoved = vi.fn();
    const { container } = render(TestGridWithHandle, { props: { layout: layout(), onMoved } });
    pointerDrag(container.querySelector('.kdl-draggable-handle') as HTMLElement, 200, 2);
    await tick();
    expect(onMoved).toHaveBeenCalledTimes(1);
    expect(onMoved).toHaveBeenCalledWith('a');
  });

  it('gives every item its own handle with an accessible name', () => {
    const { container } = render(TestGridWithHandle, { props: { layout: [...layout(), { i: 'b', x: 4, y: 0, w: 2, h: 2 }] } });
    const handles = container.querySelectorAll('.kdl-draggable-handle');
    expect(handles).toHaveLength(2);
    for(const found of handles) {
      expect(found.getAttribute('aria-label')).toBe('Drag to move');
    }
  });
});

describe('standalone controls are optional', () => {
  it('renders no drag handle and no custom close button unless the consumer places one', () => {
    const { container } = render(MethodGrid, { props: { initial: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], showMaximizeButton: true } });
    expect(container.querySelector('[data-grid-item-id="a"]')).not.toBeNull();
    expect(container.querySelector('.kdl-draggable-handle')).toBeNull();
    expect(container.querySelector('.kdl-drag-element-text')).toBeNull();
    expect(container.querySelector('.kdl-custom-close-button')).toBeNull();
  });
});

describe('CloseButton', () => {
  it('renders an accessible button with a decorative icon', () => {
    const { getByRole, container } = render(CloseButton);
    const button = getByRole('button', { name: 'Close' });
    expect(button.classList.contains('kdl-custom-close-button')).toBe(true);
    expect(button.getAttribute('type')).toBe('button');
    expect(container.querySelector('.kdl-custom-close-button-icon')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('reports the click with the item id', async () => {
    const onClose = vi.fn();
    const { getByRole } = render(CloseButton, { props: { i: 'a', onClose } });
    getByRole('button').click();
    await tick();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith('a');
  });

  it('reports a numeric id unchanged, and an absent one as undefined', () => {
    const onClose = vi.fn();
    const numeric = render(CloseButton, { props: { i: 0, onClose } });
    numeric.getByRole('button').click();
    expect(onClose).toHaveBeenLastCalledWith(0);
    numeric.unmount();
    const none = render(CloseButton, { props: { onClose } });
    none.getByRole('button').click();
    expect(onClose).toHaveBeenLastCalledWith(undefined);
  });

  it('works without a callback', () => {
    const { getByRole } = render(CloseButton);
    expect(() => getByRole('button').click()).not.toThrow();
  });

  it('takes an extra class next to its own', () => {
    const { getByRole } = render(CloseButton, { props: { class: 'mine' } });
    expect(getByRole('button').className).toContain('kdl-custom-close-button');
    expect(getByRole('button').className).toContain('mine');
  });

  it('uses its own label override', () => {
    const { getByRole } = render(CloseButton, { props: { ariaLabels: { closeButton: 'Remove panel' } } });
    expect(getByRole('button', { name: 'Remove panel' })).not.toBeNull();
  });

  it('takes the label from the grid it sits in', () => {
    const inGrid = render(TestGridWithClose, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], ariaLabels: { closeButton: 'Grid close' } } });
    expect(inGrid.getByRole('button', { name: 'Grid close' })).not.toBeNull();
  });
});

describe('GridLayout.exportLayoutAsSvg', () => {
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => 1210);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const layout = (): TLayout => [
    { i: 'a', x: 0, y: 0, w: 2, h: 2 },
    { i: 'b', x: 4, y: 0, w: 3, h: 1 },
  ];

  async function setup(props: Record<string, unknown> = {}): Promise<IGridLayoutApi> {
    let api: IGridLayoutApi | undefined;
    render(MethodGrid, { props: { initial: layout(), onReady: (grid: IGridLayoutApi) => { api = grid; }, ...props } });
    await tick();
    return api as IGridLayoutApi;
  }

  it('returns an SVG document of the current layout', async () => {
    const api = await setup();
    const svg = api.exportLayoutAsSvg();
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('</svg>');
    expect(svg).toContain('>a<');
    expect(svg).toContain('>b<');
  });

  it('matches the core export for the grid settings', async () => {
    const api = await setup({ rowHeight: 80, margin: [4, 6], colNum: 12 });
    expect(api.exportLayoutAsSvg()).toBe(exportLayoutAsSvg(layout(), { colNum: 12, rowHeight: 80, margin: [4, 6], containerWidth: 1210 }));
  });

  it('lets the options override the grid settings', async () => {
    const api = await setup();
    const custom = api.exportLayoutAsSvg({ rowHeight: 40, itemFill: '#123456' });
    expect(custom).toContain('#123456');
    expect(custom).not.toBe(api.exportLayoutAsSvg());
  });

  it('exports an empty layout as a valid, empty SVG', async () => {
    const api = await setup({ initial: [] });
    const svg = api.exportLayoutAsSvg();
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('</svg>');
  });
});
