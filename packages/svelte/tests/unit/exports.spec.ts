/**
 * The public surface of the package: the named exports are exactly the expected ones, the re-exports from the core are the core's own
 * values, and the types a consumer needs can be imported.
 */
import { describe, expect, it } from 'vitest';
import * as core from 'keystone-dashboard-layout-core';
import { EGridItemEvent, EGridLayoutEvent } from 'keystone-dashboard-layout-core';
import type { TLayout } from 'keystone-dashboard-layout-core';
import * as library from '../../src/index';
import type {
  IAsyncLayoutPersistence,
  IAsyncLayoutStorage,
  IExportLayoutAsSvgOptions,
  IGridContext,
  IGridItemCallbacks,
  IGridItemProps,
  IGridItemSnippetState,
  IGridLayoutApi,
  IGridLayoutCallbacks,
  IGridLayoutProps,
  IHttpStorageOptions,
  IIndexedDbStorageOptions,
  ILayoutAccessor,
  ILayoutPresets,
  ILayoutStorageOps,
  ILayoutStorageOptions,
  IUseAsyncLayoutStorage,
  IUseAsyncLayoutStorageOptions,
  IUseLayoutPresetsOptions,
  IUseLayoutStorageOptions,
  IActiveGesture,
} from '../../src/index';
import { EXPECTED_NAMED_EXPORTS } from '../../scripts/expected-exports.js';

/**
 * Pins the package's public API. The runtime names are listed in `scripts/expected-exports.js`, which the pack-and-install check
 * reads too, so the two can never disagree. Type-only exports are erased at runtime; the typecheck covers them.
 */
describe('public exports', () => {
  it('exports exactly the names listed for the pack-and-install check', () => {
    expect(Object.keys(library).sort()).toEqual([...EXPECTED_NAMED_EXPORTS].sort());
  });

  it('lists every name once', () => {
    expect(new Set(EXPECTED_NAMED_EXPORTS).size).toBe(EXPECTED_NAMED_EXPORTS.length);
  });

  it('exports components that are usable', () => {
    for(const name of ['GridLayout', 'GridItem', 'DragHandle', 'CloseButton'] as const) {
      expect(typeof library[name]).toBe('function');
    }
  });

  it('exports the helpers as functions', () => {
    for(const name of [
      'useGridContext',
      'tryGridContext',
      'useLayoutStorage',
      'useAsyncLayoutStorage',
      'useLayoutPresets',
      'createLayoutStorage',
      'serializeLayout',
      'deserializeLayout',
      'exportLayoutAsSvg',
      'createAsyncLayoutPersistence',
      'createHttpStorage',
      'createIndexedDbStorage',
      'createMemoryAsyncStorage',
    ] as const) {
      expect(typeof library[name]).toBe('function');
    }
  });

  it('exports the key types, which the typecheck resolves from the package entry', () => {
    // Type-only exports are erased at runtime, so each one is used as a type here: removing one from `src/index.ts` fails the typecheck.
    type TKeyTypes = [
      IActiveGesture,
      IAsyncLayoutPersistence,
      IAsyncLayoutStorage,
      IExportLayoutAsSvgOptions,
      IGridContext,
      IGridItemCallbacks,
      IGridItemProps,
      IGridItemSnippetState,
      IGridLayoutApi,
      IGridLayoutCallbacks,
      IGridLayoutProps,
      IHttpStorageOptions,
      IIndexedDbStorageOptions,
      ILayoutAccessor,
      ILayoutPresets,
      ILayoutStorageOps,
      ILayoutStorageOptions,
      IUseAsyncLayoutStorage,
      IUseAsyncLayoutStorageOptions,
      IUseLayoutPresetsOptions,
      IUseLayoutStorageOptions,
    ];
    const props: Pick<IGridLayoutProps, 'colNum' | 'rowHeight'> = { colNum: 12, rowHeight: 150 };
    const keyTypeCount: TKeyTypes['length'] = 21;
    expect(props.colNum).toBe(12);
    expect(keyTypeCount).toBe(21);
  });

  it('does not leak internals such as the cross-grid registry', () => {
    expect(library).not.toHaveProperty('registerCrossGridZone');
    expect(library).not.toHaveProperty('findCrossGridZoneAt');
  });
});

describe('serialization and SVG export re-used from core', () => {
  const layout = (): TLayout => [
    { i: 'a', x: 0, y: 0, w: 2, h: 2 },
    { i: 'b', x: 2, y: 0, w: 1, h: 3 },
  ];

  it.each(['serializeLayout', 'deserializeLayout', 'exportLayoutAsSvg'] as const)('re-exports %s unchanged, not a wrapper', name => {
    expect(library[name]).toBe(core[name]);
  });

  it('keeps the JSON shape a plain array that the other framework packages read', () => {
    const json = library.serializeLayout(layout());
    expect(Array.isArray(JSON.parse(json))).toBe(true);
    expect(library.deserializeLayout(json)).toEqual(layout());
    expect(library.deserializeLayout(JSON.stringify(layout()))).toEqual(layout());
  });

  it('reads nothing from text that is not a layout', () => {
    expect(library.deserializeLayout(null)).toBeNull();
    expect(library.deserializeLayout('not json')).toBeNull();
  });

  it('exports an empty layout as a valid SVG', () => {
    const svg = library.exportLayoutAsSvg([], { colNum: 12, rowHeight: 50, margin: [10, 10], containerWidth: 1000 });
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('</svg>');
  });
});

describe('event names re-used from core', () => {
  it('keeps the exact string values the Vue package emits', () => {
    expect(EGridItemEvent.MOVE).toBe('item-move');
    expect(EGridItemEvent.MOVED).toBe('item-moved');
    expect(EGridItemEvent.RESIZE).toBe('resize');
    expect(EGridItemEvent.RESIZED).toBe('resized');
    expect(EGridLayoutEvent.LAYOUT_UPDATED).toBe('layout-updated');
  });

  it('maps every callback to one of those event names', () => {
    expect(library.GRID_LAYOUT_CALLBACK_EVENTS.onItemMove).toBe('item-move');
    expect(library.GRID_LAYOUT_CALLBACK_EVENTS.onItemMoved).toBe('item-moved');
    expect(library.GRID_LAYOUT_CALLBACK_EVENTS.onItemResize).toBe('resize');
    expect(library.GRID_LAYOUT_CALLBACK_EVENTS.onItemResized).toBe('resized');
    expect(library.GRID_LAYOUT_CALLBACK_EVENTS.onLayoutUpdated).toBe('layout-updated');
    expect(library.GRID_ITEM_CALLBACK_EVENTS).toEqual({ onMove: 'item-move', onMoved: 'item-moved', onResize: 'resize', onResized: 'resized' });
    for(const value of Object.values(library.GRID_LAYOUT_CALLBACK_EVENTS)) {
      expect(typeof value).toBe('string');
    }
  });
});
