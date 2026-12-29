/**
 * Unit tests for drag and resize through GridLayout, including callbacks and compaction.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRawSnippet, tick } from 'svelte';
import { render } from '@testing-library/svelte';
import { ECompactType } from 'keystone-dashboard-layout-core';
import type { INativeDragEvent, INativeResizeEvent, TLayout } from 'keystone-dashboard-layout-core';
import BoundGrid from '../fixtures/BoundGrid.svelte';
import TestGrid from '../fixtures/TestGrid.svelte';

/** The recording stand-in from `tests/setup.ts`. */
interface IObserverMock {
  callback: (entries: unknown[], observer: unknown) => void;
  observe: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
}
const observers = (): IObserverMock[] => (globalThis.ResizeObserver as unknown as { instances: IObserverMock[] }).instances;

const item = (container: HTMLElement, id = 'a'): HTMLElement => container.querySelector<HTMLElement>(`[data-grid-item-id="${id}"]`) as HTMLElement;
const gridRoot = (container: HTMLElement): HTMLElement => container.querySelector<HTMLElement>('.kdl-grid-layout') as HTMLElement;
const placeholder = (container: HTMLElement): HTMLElement | null => container.querySelector<HTMLElement>('[data-kdl-placeholder]');

type TDragSender = (event: Pick<INativeDragEvent, 'type' | 'clientX' | 'clientY'>) => void;
type TResizeSender = (event: Pick<INativeResizeEvent, 'type' | 'clientX' | 'clientY' | 'edges'>) => void;

async function dragBy(el: HTMLElement, dx: number, dy: number, end = true): Promise<void> {
  const send = (el as unknown as { __nativeDragHandler: TDragSender }).__nativeDragHandler;
  send({ type: 'dragstart', clientX: 0, clientY: 0 });
  await tick();
  send({ type: 'dragmove', clientX: dx, clientY: dy });
  await tick();
  if(end) {
    send({ type: 'dragend', clientX: dx, clientY: dy });
    await tick();
  }
}

async function resizeBy(el: HTMLElement, dx: number, dy: number): Promise<void> {
  const send = (el as unknown as { __nativeResizeHandler: TResizeSender }).__nativeResizeHandler;
  const edges = { top: false, left: false, bottom: true, right: true };
  send({ type: 'resizestart', clientX: 0, clientY: 0, edges });
  await tick();
  send({ type: 'resizemove', clientX: dx, clientY: dy, edges });
  await tick();
  send({ type: 'resizeend', clientX: dx, clientY: dy, edges });
  await tick();
}

let width = 1210;
beforeEach(() => {
  width = 1210;
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => width);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GridLayout: compaction mode at runtime', () => {
  it('re-lays out once when the compaction mode changes', async () => {
    const onChange = vi.fn();
    const layout: TLayout = [
      { i: 'a', x: 0, y: 0, w: 2, h: 2 },
      { i: 'b', x: 0, y: 5, w: 2, h: 2 },
    ];
    const { rerender } = render(TestGrid, { props: { layout, compactType: ECompactType.NONE, onLayoutUpdated: onChange } });
    await tick();
    expect(onChange).not.toHaveBeenCalled();
    await rerender({ compactType: ECompactType.VERTICAL });
    await tick();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect((onChange.mock.calls[0][0] as TLayout).find((l) => l.i === 'b')?.y).toBe(2);
  });
});

describe('GridLayout: static conflicts', () => {
  const overlapping: TLayout = [
    { i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true },
    { i: 'b', x: 1, y: 1, w: 2, h: 2, isStatic: true },
  ];

  it('warns once when two static items overlap', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(TestGrid, { props: { layout: overlapping } });
    await tick();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('"a" and "b"');
  });

  it('does not warn for static items that do not overlap', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(TestGrid, {
      props: {
        layout: [
          { i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true },
          { i: 'b', x: 2, y: 0, w: 2, h: 2, isStatic: true },
        ],
      },
    });
    await tick();
    expect(warn).not.toHaveBeenCalled();
  });

  it('does not warn when a static item overlaps one that can move', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(TestGrid, {
      props: {
        layout: [
          { i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true },
          { i: 'b', x: 0, y: 0, w: 2, h: 2 },
        ],
      },
    });
    await tick();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('GridLayout: placeholder', () => {
  it('renders the default placeholder with the item geometry', async () => {
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }] } });
    await dragBy(item(container), 200, 0, false);
    const shown = placeholder(container) as HTMLElement;
    expect(shown.classList.contains('kdl-grid-placeholder')).toBe(true);
    expect(shown.getAttribute('style')).toContain('width');
  });

  it('renders a custom placeholder snippet with the dragged item', async () => {
    const placeholderSnippet = createRawSnippet((layoutItem: () => { i: string | number }) => ({
      render: () => `<em data-testid="custom">holding ${layoutItem().i}</em>`,
    }));
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], placeholder: placeholderSnippet } });
    await dragBy(item(container), 200, 0, false);
    expect(container.querySelector('.kdl-grid-placeholder-wrapper [data-testid="custom"]')?.textContent).toBe('holding a');
    expect(container.querySelector('.kdl-grid-placeholder')).toBeNull();
  });
});

describe('GridLayout: maxRows', () => {
  it('keeps a dragged item inside the allowed rows', async () => {
    const onChange = vi.fn();
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], maxRows: 3, onLayoutUpdated: onChange } });
    await dragBy(item(container), 0, 10 * 160);
    const layout = onChange.mock.calls.at(-1)?.[0] as TLayout;
    expect(layout[0].y).toBeLessThanOrEqual(1);
  });

  it('limits a resize to the allowed rows', async () => {
    const onChange = vi.fn();
    const { container } = render(BoundGrid, { props: { initial: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], onChange } });
    await resizeBy(item(container), 0, 10 * 160);
    expect((onChange.mock.calls.at(-1)?.[0] as TLayout)[0].h).toBeGreaterThanOrEqual(2);
  });
});

describe('GridLayout: swap collision mode', () => {
  it('swaps two items instead of pushing', async () => {
    const onChange = vi.fn();
    const layout: TLayout = [
      { i: 'a', x: 0, y: 0, w: 2, h: 2 },
      { i: 'b', x: 4, y: 0, w: 2, h: 2 },
    ];
    const { container } = render(TestGrid, { props: { layout, collisionMode: 'swap', onLayoutUpdated: onChange } });
    await dragBy(item(container), 400, 0);
    const result = onChange.mock.calls.at(-1)?.[0] as TLayout;
    expect(result.find((l) => l.i === 'a')).toMatchObject({ x: 4, y: 0 });
    expect(result.find((l) => l.i === 'b')).toMatchObject({ x: 0, y: 0 });
  });
});

describe('GridLayout: dragActivationDistance', () => {
  it('requires a longer press-and-move before a drag starts', async () => {
    const onMoved = vi.fn();
    const { container } = render(TestGrid, {
      props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }], dragActivationDistance: 50, itemProps: { onMoved } },
    });
    const el = item(container);
    const fire = (type: string, x: number): void => {
      const event = new MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: 0 });
      Object.defineProperty(event, 'pointerId', { value: 1 });
      Object.defineProperty(event, 'pointerType', { value: 'mouse' });
      el.dispatchEvent(event);
    };
    fire('pointerdown', 0);
    fire('pointermove', 30);
    fire('pointerup', 30);
    await tick();
    expect(onMoved).not.toHaveBeenCalled();
  });
});

describe('GridLayout: responsive', () => {
  const wide: TLayout = [{ i: 'a', x: 8, y: 0, w: 2, h: 2 }];

  it('does not resolve a breakpoint when responsive is off', async () => {
    const onBreakpointChanged = vi.fn();
    render(TestGrid, { props: { layout: wide, onBreakpointChanged } });
    await tick();
    expect(onBreakpointChanged).not.toHaveBeenCalled();
  });

  it('reports the breakpoint of the measured width on the first resolution', async () => {
    const onBreakpointChanged = vi.fn();
    render(TestGrid, { props: { layout: wide, responsive: true, onBreakpointChanged } });
    await tick();
    expect(onBreakpointChanged).toHaveBeenCalledTimes(1);
    expect(onBreakpointChanged.mock.calls[0][0]).toBe('lg');
  });

  it('uses the column count of a narrow breakpoint and pulls items back inside it', async () => {
    width = 800;
    const onLayoutUpdated = vi.fn();
    const { container } = render(TestGrid, { props: { layout: wide, responsive: true, onLayoutUpdated } });
    await tick();
    const left = Number.parseFloat(item(container).style.left || '0');
    expect(left).toBeLessThan(800);
    const result = onLayoutUpdated.mock.calls.at(-1)?.[0] as TLayout;
    expect(result[0].x + result[0].w).toBeLessThanOrEqual(6);
  });

  it('switches layout when the container is resized', async () => {
    const onBreakpointChanged = vi.fn();
    const { container } = render(TestGrid, { props: { layout: wide, responsive: true, onBreakpointChanged } });
    await tick();
    width = 500;
    for(const observer of observers()) {
      observer.callback([{ target: gridRoot(container) }], observer);
    }
    await tick();
    await tick();
    expect(onBreakpointChanged.mock.calls.at(-1)?.[0]).toBe('xs');
  });

  it('caps the columns at colNum when responsive', async () => {
    const onLayoutUpdated = vi.fn();
    render(TestGrid, { props: { layout: wide, responsive: true, colNum: 6, onLayoutUpdated } });
    await tick();
    const result = onLayoutUpdated.mock.calls.at(-1)?.[0] as TLayout;
    expect(result[0].x + result[0].w).toBeLessThanOrEqual(6);
  });

  it('is not responsive before the width is measured', async () => {
    width = 0;
    const onBreakpointChanged = vi.fn();
    render(TestGrid, { props: { layout: wide, responsive: true, onBreakpointChanged } });
    await tick();
    expect(onBreakpointChanged).not.toHaveBeenCalled();
  });
});

describe('GridItem: autoHeight', () => {
  /** Observer created for the item's content wrapper: the one whose `observe` received the wrapper element. */
  const wrapperObserver = (wrapper: Element): IObserverMock =>
    observers().find((o) => o.observe.mock.calls.some((call) => call[0] === wrapper)) as IObserverMock;

  const setup = (itemProps: Record<string, unknown> = {}, layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }]) => {
    const onChange = vi.fn();
    const result = render(TestGrid, { props: { layout, itemProps: { autoHeight: true, ...itemProps }, onLayoutUpdated: onChange } });
    const wrapper = result.container.querySelector('.kdl-grid-item-auto-height-wrapper') as HTMLElement;
    return { ...result, wrapper, onChange };
  };

  const setHeight = async (wrapper: HTMLElement, height: number): Promise<void> => {
    vi.spyOn(wrapper, 'getBoundingClientRect').mockReturnValue({ height } as DOMRect);
    const observer = wrapperObserver(wrapper);
    observer.callback([{ target: wrapper }], observer);
    await tick();
  };

  it('wraps the content and observes the wrapper', () => {
    const { wrapper } = setup();
    expect(wrapper).not.toBeNull();
    expect(wrapperObserver(wrapper)).toBeDefined();
  });

  it('does not wrap the content when autoHeight is off', () => {
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }] } });
    expect(container.querySelector('.kdl-grid-item-auto-height-wrapper')).toBeNull();
  });

  it('grows the item to the rows its content needs', async () => {
    const { wrapper, onChange } = setup();
    await setHeight(wrapper, 470);
    expect((onChange.mock.calls.at(-1)?.[0] as TLayout)[0].h).toBe(3);
  });

  it('shrinks the item when the content gets shorter', async () => {
    const { wrapper, onChange } = setup({}, [{ i: 'a', x: 0, y: 0, w: 2, h: 4 }]);
    await setHeight(wrapper, 100);
    expect((onChange.mock.calls.at(-1)?.[0] as TLayout)[0].h).toBe(1);
  });

  it('clamps to maxH', async () => {
    const { wrapper, onChange } = setup({}, [{ i: 'a', x: 0, y: 0, w: 2, h: 2, maxH: 3 }]);
    await setHeight(wrapper, 2000);
    expect((onChange.mock.calls.at(-1)?.[0] as TLayout)[0].h).toBe(3);
  });

  it('clamps to minH', async () => {
    const { wrapper, onChange } = setup({}, [{ i: 'a', x: 0, y: 0, w: 2, h: 4, minH: 2 }]);
    await setHeight(wrapper, 10);
    expect((onChange.mock.calls.at(-1)?.[0] as TLayout)[0].h).toBe(2);
  });

  it('leaves a static item alone', async () => {
    const { wrapper, onChange } = setup({}, [{ i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true }]);
    await setHeight(wrapper, 900);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('disconnects its observer when destroyed', () => {
    const { wrapper, unmount } = setup();
    const observer = wrapperObserver(wrapper);
    unmount();
    expect(observer.disconnect).toHaveBeenCalled();
  });
});
