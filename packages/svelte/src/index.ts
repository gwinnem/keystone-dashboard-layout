/**
 * `keystone-dashboard-layout-svelte` — the public entry point.
 *
 * The Svelte 5 port of the responsive dashboard grid. Layout maths, compaction and validation come from
 * `keystone-dashboard-layout-core`; this package only adds the components. Import the stylesheet once:
 * `import 'keystone-dashboard-layout-svelte/style.css';`.
 */
export { default as GridLayout } from './components/Grid/GridLayout.svelte';
export { default as GridItem } from './components/Grid/GridItem.svelte';
export { default as DragHandle } from './components/common/DragHandle.svelte';
export { default as CloseButton } from './components/common/CloseButton.svelte';
export { tryGridContext, useGridContext } from './components/Grid/grid-context';
export type { IActiveGesture, IGridContext } from './components/Grid/grid-context';
export type { IGridLayoutApi } from './components/Grid/grid-layout-api.interface';
export type { IGridLayoutProps, IGridLayoutCallbacks } from './components/Grid/grid-layout-props.interface';
export type { IGridItemProps, IGridItemCallbacks, IGridItemSnippetState } from './components/Grid/grid-item-props.interface';
export type { THeightMode } from './components/Grid/grid-layout-state';
export { GRID_LAYOUT_CALLBACK_EVENTS, GRID_ITEM_CALLBACK_EVENTS } from './components/Grid/grid-callbacks';

// Persistence: reactive storage helpers and named presets. The JSON shape is core's, shared with the Vue, React and Angular packages.
export { createLayoutStorage } from './persistence/layout-storage';
export type { ILayoutAccessor, ILayoutStorageOps, ILayoutStorageOptions } from './persistence/layout-storage';
export { useLayoutStorage } from './persistence/use-layout-storage.svelte';
export type { IUseLayoutStorageOptions } from './persistence/use-layout-storage.svelte';
export { useAsyncLayoutStorage } from './persistence/use-async-layout-storage.svelte';
export type { IUseAsyncLayoutStorage, IUseAsyncLayoutStorageOptions } from './persistence/use-async-layout-storage.svelte';
export { useLayoutPresets } from './persistence/layout-presets';
export type { ILayoutPresets, IUseLayoutPresetsOptions } from './persistence/layout-presets';

// Serialization, async stores and SVG export are core's own, re-exported so one import covers a Svelte app.
export {
  createAsyncLayoutPersistence,
  createHttpStorage,
  createIndexedDbStorage,
  createMemoryAsyncStorage,
  deserializeLayout,
  exportLayoutAsSvg,
  serializeLayout,
} from 'keystone-dashboard-layout-core';
export type {
  IAsyncLayoutPersistence,
  IAsyncLayoutStorage,
  IExportLayoutAsSvgOptions,
  IHttpStorageOptions,
  IIndexedDbStorageOptions,
} from 'keystone-dashboard-layout-core';
