import { describe, expect, it } from 'vitest';
import { EGridItemEvent, EGridLayoutEvent } from 'keystone-dashboard-layout-core';
import * as library from '../../src/index';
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

  it('does not leak internals such as the cross-grid registry', () => {
    expect(library).not.toHaveProperty('registerCrossGridZone');
    expect(library).not.toHaveProperty('findCrossGridZoneAt');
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
