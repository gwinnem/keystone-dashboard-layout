import { describe, expect, it } from 'vitest';
import * as library from '../../src/index';

describe('public exports', () => {
  it('exposes the components, the context hook and the event maps', () => {
    expect(Object.keys(library).sort()).toEqual(['GRID_ITEM_CALLBACK_EVENTS', 'GRID_LAYOUT_CALLBACK_EVENTS', 'GridItem', 'GridLayout', 'useGridContext']);
  });

  it('exports components that are usable', () => {
    expect(typeof library.GridLayout).toBe('function');
    expect(typeof library.GridItem).toBe('function');
    expect(typeof library.useGridContext).toBe('function');
  });
});
