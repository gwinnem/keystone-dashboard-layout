/** The selection state: selecting, deselecting, toggling and clearing, ranges from an anchor, what a click does, and pruning items that left. */
import { describe, expect, it } from 'vitest';
import type { TLayout } from 'keystone-dashboard-layout-core';
import {
  EMPTY_SELECTION,
  applyItemClick,
  clearSelection,
  deselectItem,
  isBackgroundClick,
  pruneSelection,
  sameIds,
  selectItem,
  toggleItem,
} from '../../src/components/Grid/grid-selection';
import type { ISelectionState } from '../../src/components/Grid/grid-selection';

const layout: TLayout = [
  { i: 'a', x: 0, y: 0, w: 1, h: 1 },
  { i: 'b', x: 1, y: 0, w: 1, h: 1 },
  { i: 'c', x: 2, y: 0, w: 1, h: 1 },
  { i: 'd', x: 3, y: 0, w: 1, h: 1 },
];
const state = (ids: (string | number)[], anchor: string | number | null = null): ISelectionState => ({ ids, anchor });
const click = (i: string, mods: { ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean } = {}) => ({ i, ctrlKey: false, metaKey: false, shiftKey: false, ...mods });

describe('selectItem', () => {
  it('replaces the selection when not additive, and always reports a change', () => {
    expect(selectItem(state(['a', 'b'], 'a'), 'c')).toEqual({ state: { ids: ['c'], anchor: 'a' }, changed: true });
  });

  it('adds to the selection when additive', () => {
    expect(selectItem(state(['a']), 'b', true).state.ids).toEqual(['a', 'b']);
  });

  it('does not add an id twice, yet still reports a change', () => {
    expect(selectItem(state(['a', 'b']), 'a', true)).toEqual({ state: { ids: ['a', 'b'], anchor: null }, changed: true });
  });

  it('selects the same item again when it is the only one', () => {
    expect(selectItem(state(['a']), 'a').state.ids).toEqual(['a']);
  });
});

describe('deselectItem', () => {
  it('removes a selected id', () => {
    expect(deselectItem(state(['a', 'b'], 'b'), 'a')).toEqual({ state: { ids: ['b'], anchor: 'b' }, changed: true });
  });

  it('changes and reports nothing for an id that is not selected', () => {
    const before = state(['a']);
    const update = deselectItem(before, 'z');
    expect(update.changed).toBe(false);
    expect(update.state).toBe(before);
  });
});

describe('toggleItem', () => {
  it('selects an unselected item, keeping the others', () => {
    expect(toggleItem(state(['a']), 'b').state.ids).toEqual(['a', 'b']);
  });

  it('deselects a selected item', () => {
    expect(toggleItem(state(['a', 'b']), 'a').state.ids).toEqual(['b']);
  });
});

describe('clearSelection', () => {
  it('empties the selection and the anchor, and reports the change', () => {
    expect(clearSelection(state(['a'], 'a'))).toEqual({ state: EMPTY_SELECTION, changed: true });
  });

  it('reports nothing when there was nothing selected, but still resets the anchor', () => {
    const update = clearSelection(state([], 'a'));
    expect(update.changed).toBe(false);
    expect(update.state.anchor).toBeNull();
  });
});

describe('pruneSelection', () => {
  it('drops ids and an anchor that are no longer in the layout', () => {
    expect(pruneSelection(state(['a', 'x'], 'x'), layout)).toEqual({ state: { ids: ['a'], anchor: null }, changed: true });
  });

  it('keeps an anchor that is still there', () => {
    expect(pruneSelection(state(['a', 'x'], 'a'), layout).state.anchor).toBe('a');
  });

  it('reports no change when every id is still there', () => {
    const update = pruneSelection(state(['a', 'b'], 'a'), layout);
    expect(update.changed).toBe(false);
    expect(update.state.ids).toEqual(['a', 'b']);
  });

  it('reports no change when only the anchor was removed', () => {
    const update = pruneSelection(state(['a'], 'x'), layout);
    expect(update.changed).toBe(false);
    expect(update.state.anchor).toBeNull();
  });

  it('empties the selection for an empty layout', () => {
    expect(pruneSelection(state(['a', 'b']), []).state.ids).toEqual([]);
  });
});

describe('applyItemClick', () => {
  it('does nothing when multiSelect is off', () => {
    expect(applyItemClick(EMPTY_SELECTION, click('a'), layout, false)).toBeNull();
  });

  it('selects only the clicked item on a plain click and moves the anchor to it', () => {
    expect(applyItemClick(state(['a', 'b'], 'a'), click('c'), layout, true)).toEqual({ state: { ids: ['c'], anchor: 'c' }, changed: true });
  });

  it('toggles on Ctrl and on Cmd', () => {
    expect(applyItemClick(state(['a'], 'a'), click('b', { ctrlKey: true }), layout, true)?.state.ids).toEqual(['a', 'b']);
    expect(applyItemClick(state(['a', 'b'], 'a'), click('b', { metaKey: true }), layout, true)?.state.ids).toEqual(['a']);
  });

  it('moves the anchor to the toggled item even when it is deselected', () => {
    expect(applyItemClick(state(['a', 'b'], 'a'), click('b', { ctrlKey: true }), layout, true)?.state.anchor).toBe('b');
  });

  it('selects the range from the anchor on Shift and keeps the anchor', () => {
    const update = applyItemClick(state(['a'], 'a'), click('c', { shiftKey: true }), layout, true);
    expect(update?.state.ids).toEqual(['a', 'b', 'c']);
    expect(update?.state.anchor).toBe('a');
    expect(update?.changed).toBe(true);
  });

  it('toggles on Shift when there is no anchor yet', () => {
    expect(applyItemClick(EMPTY_SELECTION, click('b', { shiftKey: true }), layout, true)).toEqual({ state: { ids: ['b'], anchor: 'b' }, changed: true });
  });
});

describe('isBackgroundClick', () => {
  // Two distinct event targets: the guard only compares the target with the element the handler is on.
  const grid = new EventTarget();
  const item = new EventTarget();

  it('is true only for a click on the grid itself with multiSelect on', () => {
    expect(isBackgroundClick(true, grid, grid)).toBe(true);
    expect(isBackgroundClick(true, item, grid)).toBe(false);
    expect(isBackgroundClick(false, grid, grid)).toBe(false);
  });

  it('is false for a click with no target', () => {
    expect(isBackgroundClick(true, null, grid)).toBe(false);
  });
});

describe('sameIds', () => {
  it('compares by content and order', () => {
    expect(sameIds(['a', 'b'], ['a', 'b'])).toBe(true);
    expect(sameIds(['a', 'b'], ['b', 'a'])).toBe(false);
    expect(sameIds(['a'], ['a', 'b'])).toBe(false);
    expect(sameIds([], [])).toBe(true);
  });

  it('tells a number from the same string', () => {
    expect(sameIds([1], ['1'])).toBe(false);
  });
});
