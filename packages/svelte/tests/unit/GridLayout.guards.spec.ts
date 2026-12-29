/**
 * Unit tests for the guard paths of GridLayout: events and states that must be ignored.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tick } from 'svelte';
import { render } from '@testing-library/svelte';
import { registerCrossGridZone } from 'keystone-dashboard-layout-core/gridlayout/helpers/cross-grid-registry';
import { ECompactType } from 'keystone-dashboard-layout-core';
import type { INativeDragEvent, TLayout } from 'keystone-dashboard-layout-core';
import { GridLayout } from '../../src/index';
import type { IGridContext, IGridLayoutApi } from '../../src/index';
import MethodGrid from '../fixtures/MethodGrid.svelte';
import TestGrid from '../fixtures/TestGrid.svelte';

/**
 * The branches of `GridLayout` that the other specs leave out: a grid with nothing bound, a width change inside one breakpoint, snapping,
 * an undo history that waits for a gesture to end, the maximized height, a grid with no `layoutId` of its own and a mirrored placeholder.
 */

/** 12 columns and a 10px margin make one column step 100px. */
const COL_STEP = 100;

/** The recording stand-in from `tests/setup.ts`. */
interface IObserverMock {
  callback: (entries: unknown[], observer: unknown) => void;
}
const observers = (): IObserverMock[] => (globalThis.ResizeObserver as unknown as { instances: IObserverMock[] }).instances;

type TDragHandler = (event: Pick<INativeDragEvent, 'type' | 'clientX' | 'clientY'> & Partial<INativeDragEvent>) => void;
const item = (container: HTMLElement, id = 'a'): HTMLElement => container.querySelector<HTMLElement>(`[data-grid-item-id="${id}"]`) as HTMLElement;
const placeholder = (container: HTMLElement): HTMLElement | null => container.querySelector<HTMLElement>('[data-kdl-placeholder]');
const last = (spy: ReturnType<typeof vi.fn>): TLayout => spy.mock.calls.at(-1)?.[0] as TLayout;

/** Runs a drag through the engine callback of the item. */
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

let width = 1210;

beforeEach(() => {
  width = 1210;
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => width);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GridLayout: nothing bound', () => {
  it('renders an empty grid when no layout is given', () => {
    const { container } = render(GridLayout);
    expect(container.querySelector('.kdl-grid-layout')).not.toBeNull();
    expect(container.querySelectorAll('[data-grid-item-id]')).toHaveLength(0);
  });
});

describe('GridLayout: a width change inside one breakpoint', () => {
  it('keeps the layout and reports no second breakpoint', async () => {
    width = 1300;
    const onBreakpointChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 8, y: 0, w: 2, h: 2 }], responsive: true, onBreakpointChanged } });
    await tick();
    expect(onBreakpointChanged).toHaveBeenCalledTimes(1);
    width = 1250;
    for(const observer of observers()) {
      observer.callback([{ target: container.querySelector('.kdl-grid-layout') }], observer);
    }
    await tick();
    await tick();
    expect(onBreakpointChanged).toHaveBeenCalledTimes(1);
    expect(item(container).dataset.gridItemId).toBe('a');
  });
});

describe('GridLayout: snapToGrid', () => {
  const layout = (): TLayout => [
    { i: 'a', x: 0, y: 0, w: 2, h: 2 },
    { i: 'b', x: 6, y: 4, w: 2, h: 2 },
  ];

  it('snaps a dragged item onto the edge of another one within the threshold', async () => {
    const onLayoutUpdated = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layout(), compactType: ECompactType.NONE, snapToGrid: true, onLayoutUpdated } });
    await drag(item(container), 5 * COL_STEP + 20, 0);
    expect(last(onLayoutUpdated).find(entry => entry.i === 'a')).toMatchObject({ x: 6, y: 0 });
  });

  it('leaves the item where the pointer put it when snapToGrid is off', async () => {
    const onLayoutUpdated = vi.fn();
    const { container } = render(TestGrid, { props: { layout: layout(), compactType: ECompactType.NONE, onLayoutUpdated } });
    await drag(item(container), 5 * COL_STEP + 20, 0);
    expect(last(onLayoutUpdated).find(entry => entry.i === 'a')).toMatchObject({ x: 5, y: 0 });
  });
});

describe('GridLayout: undo history during a gesture', () => {
  it('records a whole gesture as one undo point, only once it has ended', async () => {
    let api: IGridLayoutApi | undefined;
    let context: IGridContext | undefined;
    const onChange = vi.fn();
    render(MethodGrid, {
      props: {
        initial: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }],
        enableUndoRedo: true,
        onChange,
        onReady: (grid: IGridLayoutApi) => {
          api = grid;
        },
        probe: (ctx: IGridContext) => {
          context = ctx;
        },
      },
    });
    await tick();
    (context as IGridContext).beginGesture('a', 'drag');
    (context as IGridContext).moveItem('a', 3, 0, false);
    await tick();
    expect((api as IGridLayoutApi).canUndo()).toBe(false);
    (context as IGridContext).moveItem('a', 4, 0, true);
    await tick();
    expect((api as IGridLayoutApi).canUndo()).toBe(true);
    expect((api as IGridLayoutApi).undo()).toBe(true);
    await tick();
    expect(last(onChange)[0]).toMatchObject({ x: 0 });
    expect((api as IGridLayoutApi).canUndo()).toBe(false);
  });
});

describe('GridLayout: the maximized height', () => {
  const layout = (): TLayout => [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }];

  async function maximized(): Promise<HTMLElement> {
    let api: IGridLayoutApi | undefined;
    const { container } = render(MethodGrid, {
      props: {
        initial: layout(),
        onReady: (grid: IGridLayoutApi) => {
          api = grid;
        },
      },
    });
    await tick();
    (api as IGridLayoutApi).maximize('a');
    await tick();
    return item(container);
  }

  it('fills the measured height of the grid', async () => {
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(700);
    expect((await maximized()).style.height).toBe('680px');
  });

  it('falls back to the height of the layout before the grid is measured', async () => {
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(0);
    const height = (await maximized()).style.height;
    expect(height).toMatch(/^\d+px$/);
    expect(height).not.toBe('680px');
  });
});

describe('GridLayout: cross-grid drag without a layoutId', () => {
  it('still hands a dragged item to another grid, under a generated id', async () => {
    const acceptDrop = vi.fn();
    const unregister = registerCrossGridZone({
      layoutId: 'generated-target',
      isExternalDropDisabled: () => false,
      getRect: () => ({ left: 1000, top: 1000, right: 1600, bottom: 1600, width: 600, height: 600, x: 1000, y: 1000 }) as DOMRect,
      acceptDrop,
      rejectDrop: vi.fn(),
    });
    try {
      const { container, queryByTestId } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], allowCrossGridDrag: true } });
      await tick();
      await drag(item(container), 1100, 1100);
      expect(acceptDrop).toHaveBeenCalledTimes(1);
      const sourceLayoutId = acceptDrop.mock.calls[0][1] as string;
      expect(sourceLayoutId).toMatch(/^kdl-grid-\d+$/);
      expect(queryByTestId('content-a')).toBeNull();
    } finally {
      unregister();
    }
  });
});

describe('GridLayout: the placeholder of a mirrored grid', () => {
  const layout = (): TLayout => [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }];

  async function placeholderStyle(props: Record<string, unknown>, entry: TLayout = layout()): Promise<string> {
    const { container } = render(TestGrid, { props: { layout: entry, ...props } });
    await drag(item(container), COL_STEP, 0, { end: false });
    return (placeholder(container) as HTMLElement).getAttribute('style') ?? '';
  }

  it('is positioned from the right in a mirrored grid', async () => {
    const mirrored = await placeholderStyle({ isMirrored: true, useCssTransforms: false });
    const plain = await placeholderStyle({ useCssTransforms: false });
    expect(mirrored).toContain('right');
    expect(plain).not.toContain('right');
  });

  it('is positioned from the left when the dragged item opts out of mirroring', async () => {
    const style = await placeholderStyle({ isMirrored: true, useCssTransforms: false }, [{ i: 'a', x: 0, y: 0, w: 2, h: 2, isMirrored: false }]);
    expect(style).not.toContain('right');
  });
});
