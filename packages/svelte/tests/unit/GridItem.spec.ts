/**
 * Unit tests for GridItem rendering: position, size, classes, ARIA labels and handles.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { tick } from 'svelte';
import { render, screen } from '@testing-library/svelte';
import { DEFAULT_ARIA_LABELS } from 'keystone-dashboard-layout-core';
import type { TLayout } from 'keystone-dashboard-layout-core';
import { GridItem } from '../../src/index';
import { unknownItemMessage } from '../../src/components/Grid/grid-item-position';
import { styleOf } from '../style';
import NestedGrids from '../fixtures/NestedGrids.svelte';
import OrphanItem from '../fixtures/OrphanItem.svelte';
import TestGrid from '../fixtures/TestGrid.svelte';
import type { IGridContext } from '../../src/index';

const layoutOf = (): TLayout => [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }];
const item = (container: HTMLElement, id = 'a'): HTMLElement => container.querySelector<HTMLElement>(`[data-grid-item-id="${id}"]`) as HTMLElement;

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GridItem: rendering', () => {
  it('renders the body snippet with the layout entry', () => {
    render(TestGrid, { props: { layout: layoutOf() } });
    expect(screen.getByTestId('content-a').textContent).toBe('content a');
  });

  it('marks the element with its id and the base class', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    expect(item(container).classList.contains('kdl-grid-item')).toBe(true);
    expect(item(container).dataset.gridItemId).toBe('a');
  });

  it('renders every item of a layout with the right content', () => {
    render(TestGrid, { props: { layout: [...layoutOf(), { i: 'b', x: 2, y: 0, w: 2, h: 2 }] } });
    expect(screen.getByTestId('content-a')).not.toBeNull();
    expect(screen.getByTestId('content-b')).not.toBeNull();
  });

  it('finds an item with a numeric id', () => {
    render(TestGrid, { props: { layout: [{ i: 5, x: 0, y: 0, w: 2, h: 2 }] } });
    expect(screen.getByTestId('content-5')).not.toBeNull();
  });

  it('adds an extra class', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { class: 'mine' } } });
    expect(item(container).classList.contains('mine')).toBe(true);
  });
});

describe('GridItem: header and body snippets', () => {
  it('renders a header and a scrolling body when a header is given', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), withHeader: true } });
    expect(item(container).classList.contains('kdl-grid-item--has-header')).toBe(true);
    expect(container.querySelector('.kdl-grid-item-header [data-testid="header-a"]')).not.toBeNull();
    expect(container.querySelector('.kdl-grid-item-body [data-testid="content-a"]')).not.toBeNull();
  });

  it('renders no header or body wrapper without a header, so layout is unaffected', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    expect(item(container).classList.contains('kdl-grid-item--has-header')).toBe(false);
    expect(container.querySelector('.kdl-grid-item-header')).toBeNull();
    expect(container.querySelector('.kdl-grid-item-body')).toBeNull();
    expect(item(container).querySelector('[data-testid="content-a"]')).not.toBeNull();
  });

  it('hands the layout entry to both snippets', () => {
    render(TestGrid, { props: { layout: [{ i: 'x', x: 0, y: 0, w: 1, h: 1 }], withHeader: true } });
    expect(screen.getByTestId('header-x').textContent).toBe('header x');
    expect(screen.getByTestId('content-x').textContent).toBe('content x');
  });

  it('renders an item with no snippets at all', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    expect(container.querySelectorAll('[data-grid-item-id]')).toHaveLength(1);
  });
});

describe('GridItem: positioning', () => {
  it('positions with transforms by default and top/left when asked', () => {
    const transformed = render(TestGrid, { props: { layout: layoutOf() } });
    expect(styleOf(item(transformed.container))).toContain('translate3d(10px,10px,0)');
    expect(item(transformed.container).classList.contains('css-transforms')).toBe(true);
    transformed.unmount();
    const plain = render(TestGrid, { props: { layout: layoutOf(), useCssTransforms: false } });
    expect(styleOf(item(plain.container))).toContain('top:10px');
    expect(item(plain.container).classList.contains('css-transforms')).toBe(false);
  });

  it('pulls an item placed outside the columns back inside', () => {
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 40, y: 0, w: 2, h: 2 }], useCssTransforms: false, colNum: 4 } });
    // Clamped to column 2 of 4. Seed width 100: colWidth = (100 - 5 * 10) / 4 = 12.5, so left = 12.5 * 2 + 3 * 10 = 55.
    expect(styleOf(item(container))).toContain('left:55px');
  });

  it('mirrors with right and the rtl class', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), useCssTransforms: false, isMirrored: true } });
    expect(styleOf(item(container))).toContain('right:10px');
    expect(item(container).classList.contains('kdl-grid-item--rtl')).toBe(true);
  });
});

describe('GridItem: per-item settings', () => {
  it('is draggable by default', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    expect(item(container).classList.contains('kdl-grid-item--draggable')).toBe(true);
  });

  it('is static through the prop or the layout entry', () => {
    const byProp = render(TestGrid, { props: { layout: layoutOf(), itemProps: { isStatic: true } } });
    expect(item(byProp.container).classList.contains('kdl-grid-item--static')).toBe(true);
    expect(item(byProp.container).classList.contains('kdl-grid-item--draggable')).toBe(false);
    byProp.unmount();
    const byEntry = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true }] } });
    expect(item(byEntry.container).classList.contains('kdl-grid-item--static')).toBe(true);
  });

  it('can switch dragging off for one item', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { isDraggable: false } } });
    expect(item(container).classList.contains('kdl-grid-item--draggable')).toBe(false);
  });

  it('takes the layout entry over the grid default', () => {
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2, isDraggable: false }] } });
    expect(item(container).classList.contains('kdl-grid-item--draggable')).toBe(false);
  });

  it('is not draggable when edit mode is off', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), enableEditMode: false } });
    expect(item(container).classList.contains('kdl-grid-item--draggable')).toBe(false);
  });

  it('shows resize handles when asked', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), showResizeHandles: true } });
    expect(item(container).classList.contains('kdl-grid-item--show-resize-handles')).toBe(true);
  });

  it('applies the z-index and border radius of the layout entry', () => {
    const { container } = render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2, zIndex: 7 }], useBorderRadius: true, borderRadiusPx: 6 } });
    const style = styleOf(item(container));
    expect(style).toContain('z-index:7');
    expect(style).toContain('border-radius:6px');
  });
});

describe('GridItem: selection and snippet state', () => {
  it('marks a selected item with the class and tells the snippet', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { selected: true } } });
    expect(item(container).classList.contains('kdl-grid-item--selected')).toBe(true);
    expect(screen.getByTestId('content-a').dataset.selected).toBe('true');
  });

  it('is not selected by default', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    expect(item(container).classList.contains('kdl-grid-item--selected')).toBe(false);
    expect(screen.getByTestId('content-a').dataset.selected).toBe('false');
    expect(screen.getByTestId('content-a').dataset.dragging).toBe('false');
  });

  it('tells the snippet while the item is dragged', async () => {
    let context: IGridContext | undefined;
    render(TestGrid, { props: { layout: layoutOf(), probe: (c: IGridContext) => { context = c; } } });
    context?.moveItem('a', 4, 0);
    await tick();
    expect(screen.getByTestId('content-a').dataset.dragging).toBe('true');
    context?.moveItem('a', 4, 0, true);
    await tick();
    expect(screen.getByTestId('content-a').dataset.dragging).toBe('false');
  });

  it('passes the same state to the header snippet', () => {
    render(TestGrid, { props: { layout: layoutOf(), withHeader: true, itemProps: { selected: true } } });
    expect(screen.getByTestId('content-a').dataset.selected).toBe('true');
  });
});

describe('GridItem: accessibility', () => {
  it('describes an interactive item and links its instructions', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    const element = item(container);
    expect(element.getAttribute('aria-roledescription')).toBe('Draggable, resizable item');
    const instructions = container.querySelector(`#${element.getAttribute('aria-describedby')}`);
    expect(instructions?.textContent).toBe('Press arrow keys to move. Press shift plus arrow keys to resize.');
    expect(instructions?.classList.contains('kdl-visually-hidden')).toBe(true);
  });

  it('adds no description to a static item', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), itemProps: { isStatic: true } } });
    expect(item(container).hasAttribute('aria-roledescription')).toBe(false);
    expect(item(container).hasAttribute('aria-describedby')).toBe(false);
    expect(container.querySelector('.kdl-visually-hidden')).toBeNull();
  });

  it('uses localised labels from the grid', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), ariaLabels: { itemRoleDescription: 'Flyttbar', moveInstruction: 'Flytt' } } });
    expect(item(container).getAttribute('aria-roledescription')).toBe('Flyttbar');
    expect(container.querySelector('.kdl-visually-hidden')?.textContent).toBe('Flytt Press shift plus arrow keys to resize.');
  });
});

describe('GridItem: ARIA labels merge defaults, grid labels, then item labels', () => {
  it('takes every label from the core defaults when none is given', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    expect(item(container).getAttribute('aria-roledescription')).toBe(DEFAULT_ARIA_LABELS.itemRoleDescription);
    expect(container.querySelector('.kdl-visually-hidden')?.textContent).toBe(`${DEFAULT_ARIA_LABELS.moveInstruction} ${DEFAULT_ARIA_LABELS.resizeInstruction}`);
  });

  it('lets a grid label override only the keys it sets', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), ariaLabels: { moveInstruction: 'Grid move' } } });
    expect(container.querySelector('.kdl-visually-hidden')?.textContent).toBe(`Grid move ${DEFAULT_ARIA_LABELS.resizeInstruction}`);
    expect(item(container).getAttribute('aria-roledescription')).toBe(DEFAULT_ARIA_LABELS.itemRoleDescription);
  });

  it('lets an item label override the grid label for its own keys only', () => {
    const layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 2, h: 2, ariaLabels: { moveInstruction: 'Item move' } }, { i: 'b', x: 2, y: 0, w: 2, h: 2 }];
    const { container } = render(TestGrid, { props: { layout, ariaLabels: { moveInstruction: 'Grid move', itemRoleDescription: 'Grid role' } } });
    expect(container.querySelector('#kdl-grid-item-instructions-a')?.textContent).toBe(`Item move ${DEFAULT_ARIA_LABELS.resizeInstruction}`);
    expect(item(container, 'a').getAttribute('aria-roledescription')).toBe('Grid role');
    expect(container.querySelector('#kdl-grid-item-instructions-b')?.textContent).toBe(`Grid move ${DEFAULT_ARIA_LABELS.resizeInstruction}`);
  });

  it('does not change the label objects it is given', () => {
    const gridLabels = { moveInstruction: 'Grid move' };
    const itemLabels = { resizeInstruction: 'Item resize' };
    render(TestGrid, { props: { layout: [{ i: 'a', x: 0, y: 0, w: 2, h: 2, ariaLabels: itemLabels }], ariaLabels: gridLabels } });
    expect(gridLabels).toEqual({ moveInstruction: 'Grid move' });
    expect(itemLabels).toEqual({ resizeInstruction: 'Item resize' });
  });
});

describe('GridItem: errors and edge cases', () => {
  it('reports an id that has no layout entry and renders nothing for it', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(OrphanItem);
    expect(container.querySelector('[data-grid-item-id]')).toBeNull();
    expect(warn).toHaveBeenCalledWith(unknownItemMessage('ghost'));
  });

  it('throws outside a GridLayout', () => {
    expect(() => render(GridItem, { props: { i: 'a' } })).toThrow('GridItem must be rendered inside a GridLayout.');
  });

  it('does not warn for an id that exists', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(TestGrid, { props: { layout: layoutOf() } });
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('GridItem: nested grids', () => {
  it('gives each grid its own context', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    let outer: IGridContext | undefined;
    let inner: IGridContext | undefined;
    render(NestedGrids, { props: { outerProbe: (context: IGridContext) => { outer = context; }, innerProbe: (context: IGridContext) => { inner = context; } } });
    expect(outer).toBeDefined();
    expect(inner).toBeDefined();
    expect(outer).not.toBe(inner);
    expect(outer?.layout.map(entry => entry.i)).toEqual(['o']);
    expect(inner?.layout.map(entry => entry.i)).toEqual(['n']);
    expect(screen.getByTestId('inner-content')).not.toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });
});
