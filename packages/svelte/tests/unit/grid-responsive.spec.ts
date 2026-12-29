/** Responsive layouts: the breakpoint for a width, the columns in use, and the layout switched to when a breakpoint changes. */
import { describe, expect, it } from 'vitest';
import { ECompactType, EErrorMessage } from 'keystone-dashboard-layout-core';
import type { IBreakpoints, IColumns, TLayout } from 'keystone-dashboard-layout-core';
import {
  DEFAULT_BREAKPOINTS,
  DEFAULT_COLUMNS,
  findSourceLayout,
  resolveBreakpoint,
  resolveColumns,
  switchBreakpointLayout,
} from '../../src/components/Grid/grid-responsive';

const layoutOf = (...ids: string[]): TLayout => ids.map((i, index) => ({ i, x: index * 2, y: 0, w: 2, h: 2 }));

describe('defaults', () => {
  it('uses the breakpoints of the other framework packages', () => {
    expect(DEFAULT_BREAKPOINTS).toEqual({ xxl: 1600, xl: 1400, lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 });
  });

  it('uses the column counts of the other framework packages', () => {
    expect(DEFAULT_COLUMNS).toEqual({ xxl: 12, xl: 12, lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 });
  });
});

describe('resolveBreakpoint', () => {
  it.each([
    [2000, 'xxl'],
    [1601, 'xxl'],
    [1600, 'xl'],
    [1300, 'lg'],
    [1000, 'md'],
    [996, 'sm'],
    [800, 'sm'],
    [500, 'xs'],
    [480, 'xxs'],
    [1, 'xxs'],
  ])('puts a width of %i in %s', (width, expected) => {
    expect(resolveBreakpoint(DEFAULT_BREAKPOINTS, width)).toBe(expected);
  });

  it('treats a width of zero as the smallest breakpoint', () => {
    expect(resolveBreakpoint(DEFAULT_BREAKPOINTS, 0)).toBe('xxs');
  });

  it('treats a negative width as zero instead of throwing like the core helper', () => {
    expect(resolveBreakpoint(DEFAULT_BREAKPOINTS, -50)).toBe('xxs');
  });

  it('uses custom breakpoints', () => {
    const custom: IBreakpoints = { xxl: 5000, xl: 4000, lg: 3000, md: 2000, sm: 1000, xs: 500, xxs: 0 };
    expect(resolveBreakpoint(custom, 2500)).toBe('md');
  });

  it('throws the core error for breakpoints that are not all defined', () => {
    expect(() => resolveBreakpoint({ lg: 1200 } as unknown as IBreakpoints, 500)).toThrowError(EErrorMessage.INVALID_BREAKPOINT);
  });
});

describe('resolveColumns', () => {
  it('uses colNum and no breakpoint when responsive is off, whatever the width', () => {
    expect(resolveColumns(false, 24, DEFAULT_BREAKPOINTS, DEFAULT_COLUMNS, 500)).toEqual({ breakpoint: null, cols: 24 });
  });

  it('uses the breakpoint column count when responsive is on', () => {
    expect(resolveColumns(true, 12, DEFAULT_BREAKPOINTS, DEFAULT_COLUMNS, 800)).toEqual({ breakpoint: 'sm', cols: 6 });
    expect(resolveColumns(true, 12, DEFAULT_BREAKPOINTS, DEFAULT_COLUMNS, 1000)).toEqual({ breakpoint: 'md', cols: 10 });
  });

  it('caps the breakpoint column count at colNum', () => {
    expect(resolveColumns(true, 8, DEFAULT_BREAKPOINTS, DEFAULT_COLUMNS, 1300)).toEqual({ breakpoint: 'lg', cols: 8 });
    expect(resolveColumns(true, 4, DEFAULT_BREAKPOINTS, DEFAULT_COLUMNS, 800)).toEqual({ breakpoint: 'sm', cols: 4 });
  });

  it('keeps the breakpoint count when colNum is exactly equal to it', () => {
    expect(resolveColumns(true, 6, DEFAULT_BREAKPOINTS, DEFAULT_COLUMNS, 800)).toEqual({ breakpoint: 'sm', cols: 6 });
  });

  it('does not let colNum raise the count above the breakpoint', () => {
    expect(resolveColumns(true, 24, DEFAULT_BREAKPOINTS, DEFAULT_COLUMNS, 800)).toEqual({ breakpoint: 'sm', cols: 6 });
  });

  it('uses custom column counts', () => {
    const custom: IColumns = { xxl: 24, xl: 20, lg: 16, md: 12, sm: 8, xs: 4, xxs: 1 };
    expect(resolveColumns(true, 24, DEFAULT_BREAKPOINTS, custom, 1300)).toEqual({ breakpoint: 'lg', cols: 16 });
  });

  it('resolves a zero width to the smallest breakpoint', () => {
    expect(resolveColumns(true, 12, DEFAULT_BREAKPOINTS, DEFAULT_COLUMNS, 0)).toEqual({ breakpoint: 'xxs', cols: 2 });
  });
});

describe('findSourceLayout', () => {
  const fallback = layoutOf('fallback');

  it('takes the stored layout of the nearest larger breakpoint', () => {
    const lg = layoutOf('lg');
    const xl = layoutOf('xl');
    expect(findSourceLayout({ lg, xl }, DEFAULT_BREAKPOINTS, 'md', fallback)).toBe(lg);
  });

  it('skips larger breakpoints that have no stored layout', () => {
    const xl = layoutOf('xl');
    expect(findSourceLayout({ xl }, DEFAULT_BREAKPOINTS, 'sm', fallback)).toBe(xl);
  });

  it('ignores the stored layouts of smaller breakpoints', () => {
    expect(findSourceLayout({ xs: layoutOf('xs') }, DEFAULT_BREAKPOINTS, 'md', fallback)).toBe(fallback);
  });

  it('does not use the target breakpoint own layout', () => {
    expect(findSourceLayout({ md: layoutOf('md') }, DEFAULT_BREAKPOINTS, 'md', fallback)).toBe(fallback);
  });

  it('falls back to the current layout for the largest breakpoint', () => {
    expect(findSourceLayout({ lg: layoutOf('lg') }, DEFAULT_BREAKPOINTS, 'xxl', fallback)).toBe(fallback);
  });

  it('falls back to the current layout when nothing is stored', () => {
    expect(findSourceLayout({}, DEFAULT_BREAKPOINTS, 'sm', fallback)).toBe(fallback);
  });
});

describe('switchBreakpointLayout', () => {
  const base = {
    breakpoints: DEFAULT_BREAKPOINTS,
    compactType: ECompactType.VERTICAL,
    distributeEvenly: false,
  };

  it('generates a layout for the first breakpoint and stores it', () => {
    const layout = layoutOf('a', 'b');
    const result = switchBreakpointLayout({ ...base, layout, layouts: {}, from: null, to: 'lg', cols: 12 });
    expect(result.layout.map(item => item.i)).toEqual(['a', 'b']);
    expect(Object.keys(result.layouts)).toEqual(['lg']);
    expect(result.layouts.lg).toEqual(result.layout);
  });

  it('stores a copy, so later changes to the returned layout do not reach the store', () => {
    const result = switchBreakpointLayout({ ...base, layout: layoutOf('a'), layouts: {}, from: null, to: 'lg', cols: 12 });
    expect(result.layouts.lg).not.toBe(result.layout);
    expect(result.layouts.lg[0]).not.toBe(result.layout[0]);
  });

  it('stores the layout of the breakpoint being left', () => {
    const layout = layoutOf('a');
    const result = switchBreakpointLayout({ ...base, layout, layouts: {}, from: 'lg', to: 'sm', cols: 6 });
    expect(result.layouts.lg).toEqual(layout);
    expect(result.layouts.lg).not.toBe(layout);
    expect(Object.keys(result.layouts).sort()).toEqual(['lg', 'sm']);
  });

  it('fits a layout that is too wide to the narrower column count', () => {
    const layout: TLayout = [{ i: 'a', x: 8, y: 0, w: 4, h: 2 }];
    const result = switchBreakpointLayout({ ...base, layout, layouts: {}, from: 'lg', to: 'sm', cols: 6 });
    expect(result.layout[0]).toMatchObject({ x: 2, w: 4 });
  });

  it('compacts the generated layout', () => {
    const layout: TLayout = [{ i: 'a', x: 0, y: 5, w: 2, h: 2 }];
    const result = switchBreakpointLayout({ ...base, layout, layouts: {}, from: null, to: 'lg', cols: 12 });
    expect(result.layout[0].y).toBe(0);
  });

  it('honours the compact type', () => {
    const layout: TLayout = [{ i: 'a', x: 0, y: 5, w: 2, h: 2 }];
    const result = switchBreakpointLayout({ ...base, compactType: ECompactType.NONE, layout, layouts: {}, from: null, to: 'lg', cols: 12 });
    expect(result.layout[0].y).toBe(5);
  });

  it('enters a breakpoint with the layout stored for it, not the one being left', () => {
    const stored: TLayout = [{ i: 'a', x: 0, y: 0, w: 3, h: 1 }];
    const result = switchBreakpointLayout({ ...base, layout: layoutOf('a'), layouts: { sm: stored }, from: 'lg', to: 'sm', cols: 6 });
    expect(result.layout[0]).toMatchObject({ w: 3, h: 1 });
  });

  it('generates from the nearest larger stored breakpoint before the layout being left', () => {
    const lg: TLayout = [{ i: 'a', x: 0, y: 0, w: 5, h: 5 }];
    const result = switchBreakpointLayout({ ...base, layout: layoutOf('a'), layouts: { lg }, from: 'xs', to: 'md', cols: 10 });
    expect(result.layout[0]).toMatchObject({ w: 5, h: 5 });
  });

  it('does not overwrite the stored layout when the breakpoint did not change', () => {
    const stored: TLayout = [{ i: 'a', x: 0, y: 0, w: 3, h: 1 }];
    const result = switchBreakpointLayout({ ...base, layout: layoutOf('a'), layouts: { lg: stored }, from: 'lg', to: 'lg', cols: 12 });
    expect(result.layout[0]).toMatchObject({ w: 3, h: 1 });
  });

  it('does not mutate the layout or the store it is given', () => {
    const layout: TLayout = [{ i: 'a', x: 8, y: 0, w: 4, h: 2 }];
    const layouts: Record<string, TLayout> = { xl: layoutOf('x') };
    const layoutBefore = JSON.stringify(layout);
    const layoutsBefore = JSON.stringify(layouts);
    switchBreakpointLayout({ ...base, layout, layouts, from: 'lg', to: 'sm', cols: 6 });
    expect(JSON.stringify(layout)).toBe(layoutBefore);
    expect(JSON.stringify(layouts)).toBe(layoutsBefore);
  });

  it('passes distributeEvenly on to the bounds correction', () => {
    const layout: TLayout = [
      { i: 's', x: 0, y: 0, w: 2, h: 1, isStatic: true },
      { i: 'a', x: 3, y: 0, w: 2, h: 1 },
    ];
    const packed = switchBreakpointLayout({ ...base, layout, layouts: {}, from: null, to: 'xs', cols: 4 });
    const spread = switchBreakpointLayout({ ...base, distributeEvenly: true, layout, layouts: {}, from: null, to: 'xs', cols: 4 });
    expect(packed.layout.find(item => item.i === 'a')).toMatchObject({ x: 2, y: 0 });
    expect(spread.layout.find(item => item.i === 'a')).toMatchObject({ x: 0, y: 1 });
  });

  it('copes with an empty layout', () => {
    const result = switchBreakpointLayout({ ...base, layout: [], layouts: {}, from: null, to: 'lg', cols: 12 });
    expect(result.layout).toEqual([]);
    expect(result.layouts).toEqual({ lg: [] });
  });
});
