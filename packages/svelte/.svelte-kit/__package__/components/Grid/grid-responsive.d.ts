import type { ECompactType, IBreakpoints, IColumns, TLayout } from 'keystone-dashboard-layout-core';
/** The breakpoints the Vue, React and Angular packages default to: the container width, in pixels, at which each one starts. */
export declare const DEFAULT_BREAKPOINTS: IBreakpoints;
/** The column count of each default breakpoint, the same as the other framework packages. */
export declare const DEFAULT_COLUMNS: IColumns;
/** The breakpoint and column count a container width resolves to. `breakpoint` is `null` when `responsive` is off. */
export interface IResolvedColumns {
    breakpoint: string | null;
    cols: number;
}
/**
 * The breakpoint a container width falls in, using the core helper. A width of zero or less (an unmeasured or hidden container)
 * is treated as zero and so resolves to the smallest breakpoint; the core helper itself throws for a negative width.
 */
export declare function resolveBreakpoint(breakpoints: IBreakpoints, width: number): string;
/**
 * The breakpoint and column count for a container width. With `responsive` off, `colNum` is the column count outright and there
 * is no breakpoint. With it on, the breakpoint's own column count applies, capped at `colNum` (the most columns the consumer
 * allows).
 */
export declare function resolveColumns(responsive: boolean, colNum: number, breakpoints: IBreakpoints, cols: IColumns, width: number): IResolvedColumns;
/**
 * The layout a breakpoint with no layout of its own is generated from: the stored layout of the nearest larger breakpoint that
 * has one, else `fallback` (the layout in use now). Larger breakpoints are the more complete layouts, so they are the better
 * starting point for a narrower one.
 */
export declare function findSourceLayout(layouts: Record<string, TLayout>, breakpoints: IBreakpoints, target: string, fallback: TLayout): TLayout;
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
export declare function switchBreakpointLayout(input: IBreakpointSwitchInput): IBreakpointSwitchResult;
