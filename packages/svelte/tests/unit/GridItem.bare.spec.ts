/**
 * Unit tests for a GridItem rendered with no wrapper markup of its own (the bare item path).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import type { TLayout } from 'keystone-dashboard-layout-core';
import BareItemGrid from '../fixtures/BareItemGrid.svelte';
import TestGrid from '../fixtures/TestGrid.svelte';

/**
 * Items that are given no content, and the optional parts of an item (header, buttons, resize handles) in each state: present, absent
 * and turned off again. The grid is 1210px wide with 12 columns and a 10px margin.
 */

const layoutOf = (): TLayout => [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }];
const item = (container: HTMLElement, id = 'a'): HTMLElement => container.querySelector<HTMLElement>(`[data-grid-item-id="${id}"]`) as HTMLElement;

beforeEach(() => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1210);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GridItem without content', () => {
  it('renders an empty item', () => {
    const { container } = render(BareItemGrid, { props: { layout: layoutOf() } });
    expect(item(container)).not.toBeNull();
    expect(item(container).querySelector('.kdl-grid-item-header')).toBeNull();
    expect(item(container).querySelector('.kdl-grid-item-body')).toBeNull();
  });

  it('renders an empty wrapper when autoHeight is on', () => {
    const { container } = render(BareItemGrid, { props: { layout: layoutOf(), itemProps: { autoHeight: true } } });
    const wrapper = item(container).querySelector('.kdl-grid-item-auto-height-wrapper') as HTMLElement;
    expect(wrapper).not.toBeNull();
    expect(wrapper.childElementCount).toBe(0);
  });

  it('renders no wrapper when autoHeight is off', () => {
    const { container } = render(BareItemGrid, { props: { layout: layoutOf() } });
    expect(container.querySelector('.kdl-grid-item-auto-height-wrapper')).toBeNull();
  });

  it('still shows the close and maximize buttons and the resize handles', () => {
    const { container } = render(BareItemGrid, {
      props: { layout: layoutOf(), enableEditMode: true, showCloseButton: true, showMaximizeButton: true },
    });
    expect(item(container).querySelector('[data-kdl-close-button]')).not.toBeNull();
    expect(item(container).querySelector('[data-kdl-maximize-button]')).not.toBeNull();
    expect(item(container).querySelectorAll('[data-kdl-resize-handle]').length).toBeGreaterThan(0);
  });
});

describe('GridItem header', () => {
  it('splits the item into a header and a body when a header snippet is given', () => {
    const { container, getByTestId } = render(TestGrid, { props: { layout: layoutOf(), withHeader: true } });
    expect(item(container).querySelector('.kdl-grid-item-header')).not.toBeNull();
    expect(item(container).querySelector('.kdl-grid-item-body')).not.toBeNull();
    expect(getByTestId('header-a').closest('.kdl-grid-item-header')).not.toBeNull();
    expect(getByTestId('content-a').closest('.kdl-grid-item-body')).not.toBeNull();
  });

  it('keeps the content in the body when autoHeight wraps it', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), withHeader: true, itemProps: { autoHeight: true } } });
    expect(item(container).querySelector('.kdl-grid-item-body .kdl-grid-item-auto-height-wrapper')).not.toBeNull();
  });
});

describe('GridItem resize handles', () => {
  it('renders one handle per resize direction, each named for its direction', () => {
    const { container } = render(BareItemGrid, { props: { layout: layoutOf(), itemProps: { resizeHandles: ['e', 's'] } } });
    const names = Array.from(item(container).querySelectorAll<HTMLElement>('[data-kdl-resize-handle]')).map(node => node.dataset.kdlResizeHandle);
    expect(names).toEqual(['e', 's']);
    expect(item(container).querySelector('.kdl-resize-hint--e')).not.toBeNull();
    expect(item(container).querySelector('.kdl-resize-hint--s')).not.toBeNull();
  });

  it('renders none when the item is not resizable', () => {
    const { container } = render(BareItemGrid, { props: { layout: layoutOf(), itemProps: { isResizable: false } } });
    expect(item(container).querySelectorAll('[data-kdl-resize-handle]')).toHaveLength(0);
  });
});
