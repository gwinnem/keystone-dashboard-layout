import { describe, expect, it, vi } from 'vitest';
import * as api from '@/core/index';

/**
 * Guards the package entry point (`src/index.ts`), which is excluded from line coverage because it is pure re-exports.
 * Every other spec imports the module it tests directly, so nothing else would notice a name dropping out of the barrel.
 * Only runtime exports can be checked here; type-only exports are erased and are covered by the typecheck of the
 * framework packages that import them.
 */
describe('public API (src/index.ts)', () => {
  /** Runtime names that already existed before the event bus and event enums were promoted — a regression guard. */
  const established = [
    'collides',
    'compactLayout',
    'createNativeDraggable',
    'createNativeResizable',
    'createNativeAutoScroll',
    'getCompactor',
    'layoutValidator',
    'resolveAriaLabels',
    'serializeLayout',
    'deserializeLayout',
    'exportLayoutAsSvg',
    'createAsyncLayoutPersistence',
    'ECompactType',
    'EErrorMessage',
    'EMovingDirections',
  ];

  /** Runtime names added so a framework package no longer has to reach into core's source tree. */
  const promoted = [
    'EGridItemEvent',
    'EGridLayoutEvent',
    'EDragEvent',
    'createEventEmitter',
    'addWindowEventListener',
    'removeWindowEventListener',
  ];

  it.each([...established, ...promoted])('exports %s', name => {
    expect(api).toHaveProperty(name);
    expect((api as Record<string, unknown>)[name]).toBeDefined();
  });

  it('does not export the cross-grid registry from the barrel (it has its own subpath)', () => {
    expect(api).not.toHaveProperty('registerCrossGridZone');
    expect(api).not.toHaveProperty('findCrossGridZoneAt');
  });

  describe('event enums', () => {
    it('keeps the string values the Vue package emits', () => {
      expect(api.EGridItemEvent.MOVE).toBe('item-move');
      expect(api.EGridItemEvent.MOVED).toBe('item-moved');
      expect(api.EGridItemEvent.RESIZED).toBe('resized');
      expect(api.EGridLayoutEvent.LAYOUT_UPDATE).toBe('update:layout');
      expect(api.EGridLayoutEvent.LAYOUT_READY).toBe('layout-ready');
      expect(api.EDragEvent.DRAG_START).toBe('dragstart');
      expect(api.EDragEvent.DRAG_MOVE).toBe('dragmove');
      expect(api.EDragEvent.DRAG_END).toBe('dragend');
    });
  });

  describe('createEventEmitter (as exported)', () => {
    it('delivers a payload to a registered handler and stops after off()', () => {
      const bus = api.createEventEmitter<{ ping: number }>();
      const handler = vi.fn();

      bus.on('ping', handler);
      bus.emit('ping', 1);
      bus.off('ping', handler);
      bus.emit('ping', 2);

      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith(1);
    });
  });

  describe('window listeners (as exported)', () => {
    it('adds and removes a listener on window', () => {
      const callback = vi.fn();

      expect(api.addWindowEventListener('resize', callback)).toBe(true);
      window.dispatchEvent(new Event('resize'));
      expect(callback).toHaveBeenCalledTimes(1);

      api.removeWindowEventListener('resize', callback);
      window.dispatchEvent(new Event('resize'));
      expect(callback).toHaveBeenCalledTimes(1);
    });
  });
});
