/**
 * The runtime exports of `keystone-dashboard-layout-svelte`, in one place. The pack-and-install check
 * (`check-package-install.js`) and the public API spec (`tests/unit/exports.spec.ts`) both read this list, so they can never
 * disagree about what the package exports. Adding or removing an export in `src/index.ts` means changing this list, which is what
 * makes an accidental change fail loudly.
 */
export const EXPECTED_NAMED_EXPORTS = [
  'CloseButton',
  'DragHandle',
  'GRID_ITEM_CALLBACK_EVENTS',
  'GRID_LAYOUT_CALLBACK_EVENTS',
  'GridItem',
  'GridLayout',
  'createAsyncLayoutPersistence',
  'createHttpStorage',
  'createIndexedDbStorage',
  'createLayoutStorage',
  'createMemoryAsyncStorage',
  'deserializeLayout',
  'exportLayoutAsSvg',
  'serializeLayout',
  'tryGridContext',
  'useAsyncLayoutStorage',
  'useGridContext',
  'useLayoutPresets',
  'useLayoutStorage',
];
