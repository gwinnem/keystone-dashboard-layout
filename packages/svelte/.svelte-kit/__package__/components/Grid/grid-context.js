import { getContext, setContext } from 'svelte';
/** The context key. A symbol, so it can never collide with a consumer's own context keys. */
const GRID_CONTEXT_KEY = Symbol('keystone-dashboard-layout-grid');
/**
 * Provides the grid context to every descendant. Called once by `GridLayout` while it initialises. A nested grid calls it again,
 * which shadows the outer one for its own descendants only, so each grid has its own context.
 */
export function setGridContext(context) {
    setContext(GRID_CONTEXT_KEY, context);
}
/**
 * Reads the context of the nearest enclosing `GridLayout`. Must be called while a component initialises.
 *
 * @throws {Error} When there is no enclosing `GridLayout`.
 */
export function useGridContext() {
    const context = getContext(GRID_CONTEXT_KEY);
    if (!context) {
        throw new Error(`GridItem must be rendered inside a GridLayout.`);
    }
    return context;
}
