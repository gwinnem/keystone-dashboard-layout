/**
 * Unit tests for the `isMirrored` default: a grid is not mirrored unless asked, as in the Vue package.
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import type { TLayout } from 'keystone-dashboard-layout-core';
import TestGrid from '../fixtures/TestGrid.svelte';

const layoutOf = (): TLayout => [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }];
const itemOf = (container: HTMLElement): HTMLElement => container.querySelector<HTMLElement>('[data-grid-item-id="a"]') as HTMLElement;

describe('GridLayout: isMirrored', () => {
  it('is off when the prop is not set', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    expect(itemOf(container).classList.contains('kdl-grid-item--rtl')).toBe(false);
  });

  it('is off when the prop is false', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), isMirrored: false } });
    expect(itemOf(container).classList.contains('kdl-grid-item--rtl')).toBe(false);
  });

  it('mirrors the items when the prop is true', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), isMirrored: true } });
    expect(itemOf(container).classList.contains('kdl-grid-item--rtl')).toBe(true);
  });

  it('follows the prop when it changes', async () => {
    const { container, rerender } = render(TestGrid, { props: { layout: layoutOf(), isMirrored: true } });
    await rerender({ isMirrored: false });
    expect(itemOf(container).classList.contains('kdl-grid-item--rtl')).toBe(false);
  });
});
