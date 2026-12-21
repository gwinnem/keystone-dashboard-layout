import { cloneLayout, findOrGenerateResponsiveLayout, getBreakpointFromWidth, getColsFromBreakpoint, sortBreakpoints } from 'keystone-dashboard-layout-core';
/** The breakpoints the Vue, React and Angular packages default to: the container width, in pixels, at which each one starts. */
export const DEFAULT_BREAKPOINTS = { xxl: 1600, xl: 1400, lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 };
/** The column count of each default breakpoint, the same as the other framework packages. */
export const DEFAULT_COLUMNS = { xxl: 12, xl: 12, lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 };
/**
 * The breakpoint a container width falls in, using the core helper. A width of zero or less (an unmeasured or hidden container)
 * is treated as zero and so resolves to the smallest breakpoint; the core helper itself throws for a negative width.
 */
export function resolveBreakpoint(breakpoints, width) {
    return getBreakpointFromWidth(breakpoints, Math.max(0, width));
}
/**
 * The breakpoint and column count for a container width. With `responsive` off, `colNum` is the column count outright and there
 * is no breakpoint. With it on, the breakpoint's own column count applies, capped at `colNum` (the most columns the consumer
 * allows).
 */
export function resolveColumns(responsive, colNum, breakpoints, cols, width) {
    if (!responsive) {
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
export function findSourceLayout(layouts, breakpoints, target, fallback) {
    const sorted = sortBreakpoints(breakpoints);
    const index = sorted.indexOf(target);
    for (const name of sorted.slice(index + 1)) {
        const candidate = layouts[name];
        if (candidate) {
            return candidate;
        }
    }
    return fallback;
}
/**
 * Switches to another breakpoint: stores the layout of the breakpoint being left (so edits made there survive a trip through
 * another one), then takes the entered breakpoint's own stored layout, or generates one from the nearest larger breakpoint, and
 * fits it to the new column count. The result is stored for the entered breakpoint as well. Nothing is mutated.
 */
export function switchBreakpointLayout(input) {
    const layouts = { ...input.layouts };
    if (input.from !== null && input.from !== input.to) {
        layouts[input.from] = cloneLayout(input.layout);
    }
    const source = layouts[input.to] ?? findSourceLayout(layouts, input.breakpoints, input.to, input.layout);
    const layout = findOrGenerateResponsiveLayout(source, layouts, input.breakpoints, input.to, input.from ?? input.to, input.cols, input.compactType, input.distributeEvenly);
    layouts[input.to] = cloneLayout(layout);
    return { layout, layouts };
}
