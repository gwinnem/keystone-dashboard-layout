/**
 * `keystone-dashboard-layout-svelte` — the public entry point.
 *
 * The Svelte 5 port of the responsive dashboard grid. Layout maths, compaction and validation come from
 * `keystone-dashboard-layout-core`; this package only adds the components. Import the stylesheet once:
 * `import 'keystone-dashboard-layout-svelte/style.css';`.
 */
export { default as GridLayout } from './components/Grid/GridLayout.svelte';
export { default as GridItem } from './components/Grid/GridItem.svelte';
export { useGridContext } from './components/Grid/grid-context';
export type { IActiveGesture, IGridContext } from './components/Grid/grid-context';
export type { IGridLayoutApi } from './components/Grid/grid-layout-api.interface';
export type { IGridLayoutProps, IGridLayoutCallbacks } from './components/Grid/grid-layout-props.interface';
export type { IGridItemProps, IGridItemCallbacks, IGridItemSnippetState } from './components/Grid/grid-item-props.interface';
export { GRID_LAYOUT_CALLBACK_EVENTS, GRID_ITEM_CALLBACK_EVENTS } from './components/Grid/grid-callbacks';
