/**
 * Unit tests for the GridLayout height modes and the root style they produce.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import type { TLayout } from 'keystone-dashboard-layout-core';
import { buildRootStyle, resolveHeightMode } from '../../src/components/Grid/grid-layout-state';
import type { THeightMode } from '../../src/components/Grid/grid-layout-state';
import TestGrid from '../fixtures/TestGrid.svelte';

const layoutOf = (): TLayout => [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }];
const root = (container: HTMLElement): HTMLElement => container.querySelector<HTMLElement>('.kdl-grid-layout') as HTMLElement;

describe('resolveHeightMode', () => {
  it('lets an explicit mode win over autoSize, either way', () => {
    for(const mode of ['auto', 'fixed', 'scroll', 'fit'] as THeightMode[]) {
      expect(resolveHeightMode(mode, true)).toBe(mode);
      expect(resolveHeightMode(mode, false)).toBe(mode);
    }
  });

  it('follows autoSize while no mode is set', () => {
    expect(resolveHeightMode(null, true)).toBe('auto');
    expect(resolveHeightMode(null, false)).toBe('fixed');
    expect(resolveHeightMode(undefined, true)).toBe('auto');
    expect(resolveHeightMode(undefined, false)).toBe('fixed');
  });
});

describe('buildRootStyle: heightMode', () => {
  const style = (autoSize: boolean, mode?: THeightMode | null): string => buildRootStyle(autoSize, 330, 200, 'ease', undefined, mode);

  it('is unchanged without a mode: the height follows autoSize and nothing scrolls', () => {
    expect(style(true)).toBe('height:330px;--kdl-transition-duration:200ms;--kdl-transition-timing:ease');
    expect(style(false)).toBe('--kdl-transition-duration:200ms;--kdl-transition-timing:ease');
    expect(style(true, null)).toBe(style(true));
  });

  it('auto sets the height to the layout and does not scroll', () => {
    expect(style(false, 'auto')).toBe('height:330px;--kdl-transition-duration:200ms;--kdl-transition-timing:ease');
  });

  it('fixed sets no height and no overflow', () => {
    expect(style(true, 'fixed')).toBe('--kdl-transition-duration:200ms;--kdl-transition-timing:ease');
  });

  it('scroll sets no height and scrolls vertically', () => {
    expect(style(true, 'scroll')).toBe('overflow-y:auto;--kdl-transition-duration:200ms;--kdl-transition-timing:ease');
  });

  it('fit fills the parent and scrolls vertically', () => {
    expect(style(true, 'fit')).toBe('height:100%;overflow-y:auto;--kdl-transition-duration:200ms;--kdl-transition-timing:ease');
  });

  it('keeps the grid-line properties after the height and overflow', () => {
    expect(buildRootStyle(true, 330, 200, 'ease', { column: 100, row: 160 }, 'fit')).toBe(
      'height:100%;overflow-y:auto;--kdl-transition-duration:200ms;--kdl-transition-timing:ease;--kdl-grid-line-column-size:100px;--kdl-grid-line-row-size:160px',
    );
  });
});

describe('GridLayout: heightMode', () => {
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1210);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sizes the container to the layout by default', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf() } });
    expect(root(container).style.height).toBe('330px');
    expect(root(container).style.overflowY).toBe('');
  });

  it('follows autoSize off when no mode is set', () => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), autoSize: false } });
    expect(root(container).style.height).toBe('');
  });

  it.each([
    ['auto', '330px', ''],
    ['fixed', '', ''],
    ['scroll', '', 'auto'],
    ['fit', '100%', 'auto'],
  ] as const)('applies the %s mode to the container', (mode, height, overflow) => {
    const { container } = render(TestGrid, { props: { layout: layoutOf(), heightMode: mode } });
    expect(root(container).style.height).toBe(height);
    expect(root(container).style.overflowY).toBe(overflow);
  });

  it('lets heightMode win over autoSize', () => {
    const fixed = render(TestGrid, { props: { layout: layoutOf(), autoSize: true, heightMode: 'fixed' } });
    expect(root(fixed.container).style.height).toBe('');
    const auto = render(TestGrid, { props: { layout: layoutOf(), autoSize: false, heightMode: 'auto' } });
    expect(root(auto.container).style.height).toBe('330px');
  });

  it('follows a mode that changes while mounted', async () => {
    const { container, rerender } = render(TestGrid, { props: { layout: layoutOf(), heightMode: 'auto' } });
    await rerender({ layout: layoutOf(), heightMode: 'fit' });
    expect(root(container).style.height).toBe('100%');
    expect(root(container).style.overflowY).toBe('auto');
    await rerender({ layout: layoutOf(), heightMode: null });
    expect(root(container).style.height).toBe('330px');
    expect(root(container).style.overflowY).toBe('');
  });
});
