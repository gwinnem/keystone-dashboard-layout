/**
 * Unit tests for GridLayout rendering, props, context and validation errors.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { ECompactType, EErrorMessage } from 'keystone-dashboard-layout-core';
import type { IPositionStrategy, TLayout } from 'keystone-dashboard-layout-core';
import type { IGridContext } from '../../src/index';
import { styleOf } from '../style';
import BoundGrid from '../fixtures/BoundGrid.svelte';
import TestGrid from '../fixtures/TestGrid.svelte';

const layoutOf = (): TLayout => [
  { i: 'a', x: 0, y: 0, w: 2, h: 2 },
  { i: 'b', x: 2, y: 0, w: 2, h: 3 },
];

const items = (container: HTMLElement): HTMLElement[] => Array.from(container.querySelectorAll<HTMLElement>('[data-grid-item-id]'));
const root = (container: HTMLElement): HTMLElement => container.querySelector<HTMLElement>('.kdl-grid-layout') as HTMLElement;

/** Renders a grid and returns the context its probe captured. */
function renderWithContext(props: Record<string, unknown> = {}): { container: HTMLElement; context: IGridContext; rerender: (next: Record<string, unknown>) => Promise<void> } {
  let captured: IGridContext | undefined;
  const { container, rerender } = render(TestGrid, { props: { layout: layoutOf(), probe: (context: IGridContext) => { captured = context; }, ...props } });
  return { container, context: captured as IGridContext, rerender: rerender as (next: Record<string, unknown>) => Promise<void> };
}

describe('GridLayout: rendering', () => {
  it('renders the root element and one item per layout entry', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    expect(root(container)).not.toBeNull();
    expect(items(container).map(element => element.dataset.gridItemId)).toEqual(['a', 'b']);
  });

  it('renders an empty layout cleanly', () => {
    const { container } = render(TestGrid, { props: { layout: [] } });
    expect(root(container)).not.toBeNull();
    expect(items(container)).toHaveLength(0);
    expect(styleOf(root(container))).toContain('height:10px');
  });

  it('sizes the container to the bottom of the layout', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    // The tallest item reaches row 3: 3 * (150 + 10) + 10.
    expect(styleOf(root(container))).toContain('height:490px');
  });

  it('leaves the height alone when auto-size is off', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), autoSize: false } });
    expect(styleOf(root(container))).not.toContain('height:');
  });

  it('adds an extra class to the root', () => {
    const { container } = render(TestGrid, { props: { layout: [], class: 'mine' } });
    expect(root(container).className).toBe('kdl-grid-layout mine');
  });

  it('sets the transition custom properties', () => {
    const { container } = render(TestGrid, { props: { layout: [], transitionDurationMs: 350, transitionTimingFunction: 'linear' } });
    const style = styleOf(root(container));
    expect(style).toContain('--kdl-transition-duration:350ms');
    expect(style).toContain('--kdl-transition-timing:linear');
  });

  it('uses the Vue defaults for the transition', () => {
    const { container } = render(TestGrid, { props: { layout: [] } });
    const style = styleOf(root(container));
    expect(style).toContain('--kdl-transition-duration:200ms');
    expect(style).toContain('--kdl-transition-timing:ease');
  });
});

describe('GridLayout: settling', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** Replaces the animation-frame functions with a queue the test steps through by hand. */
  function captureFrames(): { frames: FrameRequestCallback[]; cancel: ReturnType<typeof vi.fn> } {
    const frames: FrameRequestCallback[] = [];
    const cancel = vi.fn();
    vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(callback => frames.push(callback));
    vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(cancel);
    return { frames, cancel };
  }

  const isSettling = (container: HTMLElement): boolean => root(container).hasAttribute('data-kdl-settling');

  it('is settling at first and stays so while there is no measured width', async () => {
    const { frames } = captureFrames();
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    await tick();
    expect(isSettling(container)).toBe(true);
    // jsdom has no layout, so the width stays 0 and no frame is ever requested.
    expect(frames).toHaveLength(0);
  });

  it('settles two animation frames after the width is measured', async () => {
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1210);
    const { frames } = captureFrames();
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    await tick();
    expect(isSettling(container)).toBe(true);
    expect(frames).toHaveLength(1);
    frames.shift()?.(0);
    await tick();
    // The first frame only queues the second one.
    expect(isSettling(container)).toBe(true);
    expect(frames).toHaveLength(1);
    frames.shift()?.(0);
    await tick();
    expect(isSettling(container)).toBe(false);
  });

  it('uses the measured width for the items', async () => {
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1210);
    captureFrames();
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    await tick();
    // 1210 wide, 12 columns, 10px margins: a column is 90px and a 2-column item is 190px wide.
    expect(styleOf(items(container)[0])).toContain('width:190px');
  });

  it('cancels its pending frames when the grid is removed', async () => {
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1210);
    const { cancel } = captureFrames();
    const { unmount } = render(TestGrid, { props: { layout: layoutOf() } });
    await tick();
    unmount();
    expect(cancel).toHaveBeenCalled();
  });
});

describe('GridLayout: validation', () => {
  it('rejects an invalid layout with the core validator message', () => {
    expect(() => render(TestGrid, { props: { layout: [{ i: 'a' }] as unknown as TLayout } })).toThrow(EErrorMessage.INVALID_LAYOUT_VALIDATED);
  });

  it('accepts string and number ids', () => {
    const layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 1, h: 1 }, { i: 2, x: 1, y: 0, w: 1, h: 1 }];
    const { container } = render(TestGrid, { props: { layout } });
    expect(items(container)).toHaveLength(2);
  });
});

describe('GridLayout: compaction and the bound layout', () => {
  it('shows an item at its compacted position straight away', () => {
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 5, w: 2, h: 2 }] } });
    expect(styleOf(items(container)[0])).toContain('translate3d(10px,10px,0)');
  });

  it('writes the compacted layout back to a bound layout', async () => {
    const onChange = vi.fn();
    render(BoundGrid, { props: { initial: [{ i: 'a', x: 0, y: 5, w: 2, h: 2 }], onChange } });
    await tick();
    const last = onChange.mock.calls.at(-1)?.[0] as TLayout;
    expect(last[0]).toMatchObject({ i: 'a', x: 0, y: 0 });
  });

  it('calls onLayoutUpdated once when compaction changed the layout', async () => {
    const onLayoutUpdated = vi.fn();
    render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 5, w: 2, h: 2 }], onLayoutUpdated } });
    await tick();
    expect(onLayoutUpdated).toHaveBeenCalledTimes(1);
    expect((onLayoutUpdated.mock.calls[0][0] as TLayout)[0].y).toBe(0);
  });

  it('does not call onLayoutUpdated for a layout that is already compact', async () => {
    const onLayoutUpdated = vi.fn();
    render(TestGrid, { props: { layout: layoutOf(), onLayoutUpdated } });
    await tick();
    expect(onLayoutUpdated).not.toHaveBeenCalled();
  });

  it('keeps a gap when the compact type is none', () => {
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 5, w: 2, h: 2 }], compactType: ECompactType.NONE } });
    // top = 150 * 5 + 6 * 10
    expect(styleOf(items(container)[0])).toContain('translate3d(10px,810px,0)');
  });

  it('uses a custom compactor', async () => {
    const compactor = { type: 'custom', compact: (layout: TLayout): TLayout => layout.map(item => ({ ...item, y: 2 })) };
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], compactor } });
    await tick();
    expect(styleOf(items(container)[0])).toContain('translate3d(10px,330px,0)');
  });
});

describe('GridLayout: positioning', () => {
  it('positions with top and left when transforms are off', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), useCssTransforms: false } });
    const style = styleOf(items(container)[0]);
    expect(style).toContain('top:10px');
    expect(style).toContain('left:10px');
    expect(style).not.toContain('translate3d');
  });

  it('uses a custom position strategy over useCssTransforms', () => {
    const positionStrategy: IPositionStrategy = { type: 'custom', getStyle: () => ({ position: 'absolute', inset: '0' }) };
    const { container } = render(TestGrid, { props: { layout: layoutOf(), positionStrategy } });
    // jsdom normalises a bare `0` length to `0px`; a browser keeps what was written.
    expect(styleOf(items(container)[0])).toMatch(/^position:absolute;inset:0(px)?$/);
  });
});

describe('GridLayout: props change at runtime', () => {
  it('re-renders without remounting', async () => {
    const { container, rerender } = renderWithContext();
    const before = root(container);
    const firstItem = items(container)[0];
    await rerender({ rowHeight: 100 });
    expect(root(container)).toBe(before);
    expect(items(container)[0]).toBe(firstItem);
    // 3 rows * (100 + 10) + 10
    expect(styleOf(root(container))).toContain('height:340px');
  });

  it('passes new settings on through the context', async () => {
    const { context, rerender } = renderWithContext();
    expect(context.colNum).toBe(12);
    await rerender({ colNum: 6, isMirrored: true });
    expect(context.colNum).toBe(6);
    expect(context.isMirrored).toBe(true);
  });
});

describe('GridLayout: context defaults', () => {
  it('matches the Vue and React defaults', () => {
    const { context } = renderWithContext({ layout: [] });
    expect(context).toMatchObject({
      colNum: 12,
      rowHeight: 150,
      margin: [10, 10],
      containerWidth: 100,
      isDraggable: true,
      isResizable: true,
      enableEditMode: true,
      isMirrored: false,
      showResizeHandles: false,
      resizeHandleColor: 'rgb(94 94 94 / 45%)',
      borderRadiusPx: 10,
      useBorderRadius: false,
    });
    expect(context.resizeHandles).toEqual(['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']);
    expect(context.positionStrategy.type).toBe('transform');
    expect(context.ariaLabels).toBeUndefined();
  });

  it('exposes the working layout', () => {
    const { context } = renderWithContext();
    expect(context.layout.map(item => item.i)).toEqual(['a', 'b']);
  });
});

describe('GridLayout: callbacks through moveItem and resizeItem', () => {
  it('fires onItemMove while moving and the completed callbacks at the end', async () => {
    const onItemMove = vi.fn();
    const onItemMoved = vi.fn();
    const onLayoutUpdated = vi.fn();
    const { context } = renderWithContext({ onItemMove, onItemMoved, onLayoutUpdated });
    context.moveItem('b', 5, 0);
    await tick();
    expect(onItemMove).toHaveBeenCalledWith('b', 5, 0);
    expect(onItemMoved).not.toHaveBeenCalled();
    expect(onLayoutUpdated).not.toHaveBeenCalled();
    context.moveItem('b', 6, 0, true);
    await tick();
    expect(onItemMove).toHaveBeenCalledTimes(2);
    expect(onItemMoved).toHaveBeenCalledWith('b', 6, 0);
    expect(onLayoutUpdated).toHaveBeenCalledTimes(1);
  });

  it('moves the item in the layout', async () => {
    const { context } = renderWithContext();
    context.moveItem('b', 7, 0, true);
    await tick();
    expect(context.layout.find(item => item.i === 'b')?.x).toBe(7);
  });

  it('fires onItemResize and onItemResized with grid units and pixels', async () => {
    const onItemResize = vi.fn();
    const onItemResized = vi.fn();
    const onLayoutUpdated = vi.fn();
    const { context } = renderWithContext({ onItemResize, onItemResized, onLayoutUpdated });
    context.resizeItem('a', 4, 3);
    await tick();
    // Container width is the seed 100, so the column width is (100 - 10 * 13) / 12 = -2.5.
    expect(onItemResize).toHaveBeenCalledWith('a', 3, 4, 470, 20);
    expect(onItemResized).not.toHaveBeenCalled();
    context.resizeItem('a', 4, 3, true);
    await tick();
    expect(onItemResized).toHaveBeenCalledWith('a', 3, 4, 470, 20);
    expect(onLayoutUpdated).toHaveBeenCalledTimes(1);
  });

  it('resizes the item in the layout', async () => {
    const { context } = renderWithContext();
    context.resizeItem('a', 1, 5, true);
    await tick();
    expect(context.layout.find(item => item.i === 'a')).toMatchObject({ w: 1, h: 5 });
  });

  it('does nothing for an unknown or static item', async () => {
    const onItemMove = vi.fn();
    const onItemResize = vi.fn();
    const layout: TLayout = [{ i: 'fixed', x: 0, y: 0, w: 2, h: 2, isStatic: true }];
    const { context } = renderWithContext({ layout, onItemMove, onItemResize });
    context.moveItem('nope', 1, 1);
    context.moveItem('fixed', 1, 1);
    context.resizeItem('nope', 1, 1);
    context.resizeItem('fixed', 3, 3);
    await tick();
    expect(onItemMove).not.toHaveBeenCalled();
    expect(onItemResize).not.toHaveBeenCalled();
    expect(context.layout[0]).toMatchObject({ x: 0, y: 0, w: 2, h: 2 });
  });

  it('never throws when no callback is given', () => {
    const { context } = renderWithContext();
    expect(() => {
      context.moveItem('a', 3, 3, true);
      context.resizeItem('a', 3, 3, true);
    }).not.toThrow();
  });

  it('calls the callbacks of the item that moved', async () => {
    const onMove = vi.fn();
    const onMoved = vi.fn();
    const onResize = vi.fn();
    const onResized = vi.fn();
    const { context } = renderWithContext({ itemProps: { onMove, onMoved, onResize, onResized } });
    context.moveItem('a', 4, 0, true);
    context.resizeItem('a', 2, 4, true);
    await tick();
    expect(onMove).toHaveBeenCalledWith('a', 4, 0);
    expect(onMoved).toHaveBeenCalledWith('a', 4, 0);
    expect(onResize).toHaveBeenCalledTimes(1);
    expect(onResized).toHaveBeenCalledTimes(1);
  });

  it('registers and unregisters item callbacks', () => {
    const { context } = renderWithContext();
    const onMove = vi.fn();
    const unregister = context.registerItem('b', () => ({ callbacks: { onMove } }));
    context.moveItem('b', 5, 0);
    expect(onMove).toHaveBeenCalledTimes(1);
    unregister();
    context.moveItem('b', 6, 0);
    expect(onMove).toHaveBeenCalledTimes(1);
  });

  it('tracks the gesture in progress and clears it on the final call', async () => {
    const { context } = renderWithContext();
    expect(context.activeGesture).toBeNull();
    context.moveItem('a', 3, 0);
    expect(context.activeGesture).toEqual({ id: 'a', kind: 'drag' });
    context.resizeItem('b', 2, 2);
    expect(context.activeGesture).toEqual({ id: 'b', kind: 'resize' });
    context.resizeItem('b', 2, 2, true);
    expect(context.activeGesture).toBeNull();
    await tick();
  });

  it('does not start a gesture for an unknown item', () => {
    const { context } = renderWithContext();
    context.moveItem('nope', 1, 1);
    expect(context.activeGesture).toBeNull();
  });

  it('marks the dragged item and only that one while dragging', async () => {
    const { container, context } = renderWithContext();
    context.moveItem('a', 6, 0);
    await tick();
    const [a, b] = items(container);
    expect(a.className).toContain('kdl-grid-item--dragging');
    expect(b.className).not.toContain('kdl-grid-item--dragging');
    context.moveItem('a', 6, 0, true);
    await tick();
    expect(items(container)[0].className).not.toContain('kdl-grid-item--dragging');
  });

  it('marks the resized item while resizing', async () => {
    const { container, context } = renderWithContext();
    context.resizeItem('b', 3, 3);
    await tick();
    expect(items(container)[1].className).toContain('kdl-grid-item--resizing');
    context.resizeItem('b', 3, 3, true);
    await tick();
    expect(items(container)[1].className).not.toContain('kdl-grid-item--resizing');
  });

  it('clamps a resize to the item min and max size', async () => {
    const { context } = renderWithContext({ itemProps: { minW: 2, maxW: 3, minH: 2, maxH: 4 } });
    context.resizeItem('a', 1, 1, true);
    await tick();
    expect(context.layout.find(item => item.i === 'a')).toMatchObject({ w: 2, h: 2 });
    context.resizeItem('a', 9, 9, true);
    await tick();
    expect(context.layout.find(item => item.i === 'a')).toMatchObject({ w: 3, h: 4 });
  });

  it('ignores moves and resizes for an item made static by its prop', async () => {
    const onItemMove = vi.fn();
    const { context } = renderWithContext({ onItemMove, itemProps: { isStatic: true } });
    context.moveItem('a', 5, 0);
    context.resizeItem('a', 5, 5);
    await tick();
    expect(onItemMove).not.toHaveBeenCalled();
    expect(context.layout.find(item => item.i === 'a')).toMatchObject({ x: 0, w: 2 });
  });

  it('blocks a colliding move when preventCollision is on', async () => {
    const { context } = renderWithContext({ preventCollision: true });
    context.moveItem('b', 0, 0, true);
    await tick();
    expect(context.layout.find(item => item.i === 'b')).toMatchObject({ x: 2, y: 0 });
  });
});
