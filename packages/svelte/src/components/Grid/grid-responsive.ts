import { cloneLayout, findOrGenerateResponsiveLayout, getBreakpointFromWidth, getColsFromBreakpoint, sortBreakpoints } from 'keystone-dashboard-layout-core';
import type { ECompactType, IBreakpoints, IColumns, TLayout } from 'keystone-dashboard-layout-core';

/** The breakpoints the Vue, React and Angular packages default to: the container width, in pixels, at which each one starts. */
export const DEFAULT_BREAKPOINTS: IBreakpoints = { xxl: 1600, xl: 1400, lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 };

/** The column count of each default breakpoint, the same as the other framework packages. */
export const DEFAULT_COLUMNS: IColumns = { xxl: 12, xl: 12, lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 };

/** The breakpoint and column count a container width resolves to. `breakpoint` is `null` when `responsive` is off. */
export interface IResolvedColumns {
  breakpoint: string | null;
  cols: number;
}

/**
 * The breakpoint a container width falls in, using the core helper. A width of zero or less (an unmeasured or hidden container)
 * is treated as zero and so resolves to the smallest breakpoint; the core helper itself throws for a negative width.
 */
export function resolveBreakpoint(breakpoints: IBreakpoints, width: number): string {
  return getBreakpointFromWidth(breakpoints, Math.max(0, width));
}

/**
 * The breakpoint and column count for a container width. With `responsive` off, `colNum` is the column count outright and there
 * is no breakpoint. With it on, the breakpoint's own column count applies, capped at `colNum` (the most columns the consumer
 * allows).
 */
export function resolveColumns(responsive: boolean, colNum: number, breakpoints: IBreakpoints, cols: IColumns, width: number): IResolvedColumns {
  if(!responsive) {
    return { breakpoint: null, cols: colNum };
  }
  const breakpoint = resolveBreakpoint(breakpoints, width);
  return { breakpoint, cols: Math.min(colNum, getColsFromBreakpoint(breakpoint, cols)) };
}

/**
 * The layout a breakpoint with no layout of its own is generated from: the stored layout of the nearest larger breakpoint that
 * has one, else `fallback` (the layout in use now). Larger breakpoints are the more complete layouts, so they are the better
 * starting point for a narrower one.
 */
export function findSourceLayout(layouts: Record<string, TLayout>, breakpoints: IBreakpoints, target: string, fallback: TLayout): TLayout {
  const sorted = sortBreakpoints(breakpoints);
  const index = sorted.indexOf(target);
  for(const name of sorted.slice(index + 1)) {
    const candidate = layouts[name];
    if(candidate) {
      return candidate;
    }
  }
  return fallback;
}

/** What a switch to another breakpoint needs. */
export interface IBreakpointSwitchInput {
  /** The layout in use now, for the breakpoint being left. */
  layout: TLayout;
  /** Every breakpoint's stored layout so far. */
  layouts: Record<string, TLayout>;
  breakpoints: IBreakpoints;
  /** The breakpoint being left, or `null` for the first resolution. */
  from: string | null;
  /** The breakpoint being entered. */
  to: string;
  /** The column count at the new breakpoint. */
  cols: number;
  compactType: ECompactType;
  distributeEvenly: boolean;
}

/** The result of a breakpoint switch: the layout to use, and the updated store. Neither input is mutated. */
export interface IBreakpointSwitchResult {
  layout: TLayout;
  layouts: Record<string, TLayout>;
}

/**
 * Switches to another breakpoint: stores the layout of the breakpoint being left (so edits made there survive a trip through
 * another one), then takes the entered breakpoint's own stored layout, or generates one from the nearest larger breakpoint, and
 * fits it to the new column count. The result is stored for the entered breakpoint as well. Nothing is mutated.
 */
export function switchBreakpointLayout(input: IBreakpointSwitchInput): IBreakpointSwitchResult {
  const layouts: Record<string, TLayout> = { ...input.layouts };
  if(input.from !== null && input.from !== input.to) {
    layouts[input.from] = cloneLayout(input.layout);
  }
  const source = layouts[input.to] ?? findSourceLayout(layouts, input.breakpoints, input.to, input.layout);
  // The core helper takes a "last breakpoint" for fallback but never reads it: the source layout is already chosen above. The entered
  // breakpoint is passed, which is always a valid value for it, so the result cannot depend on `from` here.
  const layout = findOrGenerateResponsiveLayout(source, layouts, input.breakpoints, input.to, input.to, input.cols, input.compactType, input.distributeEvenly);
  layouts[input.to] = cloneLayout(layout);
  return { layout, layouts };
}
