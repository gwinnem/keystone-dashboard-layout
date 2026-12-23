import { computeRangeSelection } from 'keystone-dashboard-layout-core';
import type { IItemClickedData, TLayout } from 'keystone-dashboard-layout-core';

/** The id of a layout item. */
export type TItemId = string | number;

/**
 * The selection of a grid with `multiSelect` on, plus the anchor of the next Shift-click range.
 *
 * The state is a plain value and every function below returns a new one, so the grid can keep it in a bindable prop and a test can
 * check each step without a component.
 */
export interface ISelectionState {
  /** The selected ids, in the order they were selected (the first one is the anchor `alignSelected` aligns the others to). */
  ids: readonly TItemId[];
  /**
   * The last item selected without Shift: a plain click or a Ctrl/Cmd toggle. A Shift-click selects the range from here to the
   * clicked item and leaves the anchor where it is, so repeated Shift-clicks always range from the same point. `null` until the
   * first click.
   */
  anchor: TItemId | null;
}

/** A new selection state and whether the selection changed in a way the consumer must be told about (`onSelectionChanged`). */
export interface ISelectionUpdate {
  state: ISelectionState;
  changed: boolean;
}

/** Whether two id lists hold the same ids in the same order. */
export function sameIds(a: readonly TItemId[], b: readonly TItemId[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

/** The selection of a grid nothing has been selected in. */
export const EMPTY_SELECTION: ISelectionState = { ids: [], anchor: null };

/**
 * Selects an item. Not additive (a plain click) replaces the whole selection with this item; additive adds it to the selection
 * and keeps the rest. Always reports a change, like the Vue package. The anchor is left alone.
 */
export function selectItem(state: ISelectionState, id: TItemId, additive = false): ISelectionUpdate {
  if(!additive) {
    return { state: { ids: [id], anchor: state.anchor }, changed: true };
  }
  const ids = state.ids.includes(id) ? state.ids : [...state.ids, id];
  return { state: { ids, anchor: state.anchor }, changed: true };
}

/** Removes an item from the selection. Nothing changes, and nothing is reported, when it was not selected. */
export function deselectItem(state: ISelectionState, id: TItemId): ISelectionUpdate {
  if(!state.ids.includes(id)) {
    return { state, changed: false };
  }
  return { state: { ids: state.ids.filter(selected => selected !== id), anchor: state.anchor }, changed: true };
}

/** Selects an item that is not selected and deselects one that is: the Shift/Ctrl/Cmd-click gesture. */
export function toggleItem(state: ISelectionState, id: TItemId): ISelectionUpdate {
  return state.ids.includes(id) ? deselectItem(state, id) : selectItem(state, id, true);
}

/**
 * Empties the selection. The anchor is reset even when nothing was selected, because a range anchored on an item outside the
 * (now empty) selection would be a confusing starting point for the next Shift-click. Nothing is reported when the selection was
 * already empty.
 */
export function clearSelection(state: ISelectionState): ISelectionUpdate {
  return { state: EMPTY_SELECTION, changed: state.ids.length > 0 };
}

/**
 * Drops every selected id that has no entry in the layout any more (an item that was closed or removed by the consumer, or a
 * layout that was replaced), and the anchor when its item is gone: a range from a removed anchor would silently fall back to the
 * target alone. Reports a change only when the selection itself shrank.
 */
export function pruneSelection(state: ISelectionState, layout: TLayout): ISelectionUpdate {
  const present = new Set(layout.map(item => item.i));
  const ids = state.ids.filter(id => present.has(id));
  const anchor = state.anchor !== null && present.has(state.anchor) ? state.anchor : null;
  return { state: { ids, anchor }, changed: ids.length !== state.ids.length };
}

/**
 * Applies a click on an item. Returns `null`, and changes nothing, when `multiSelect` is off: items report every click whether or
 * not the grid selects, so this check is what keeps the feature off by default.
 *
 * - Shift with an anchor replaces the selection with the range from the anchor to the clicked item (in layout order) and keeps
 *   the anchor.
 * - Shift without an anchor, Ctrl or Cmd toggles the clicked item.
 * - A plain click selects only the clicked item.
 *
 * Every click except a Shift range moves the anchor to the clicked item.
 */
export function applyItemClick(state: ISelectionState, click: IItemClickedData, layout: TLayout, multiSelect: boolean): ISelectionUpdate | null {
  if(!multiSelect) {
    return null;
  }
  if(click.shiftKey && state.anchor !== null) {
    return { state: { ids: computeRangeSelection(layout, state.anchor, click.i), anchor: state.anchor }, changed: true };
  }
  const update = click.shiftKey || click.ctrlKey || click.metaKey ? toggleItem(state, click.i) : selectItem(state, click.i, false);
  return { state: { ids: update.state.ids, anchor: click.i }, changed: update.changed };
}

/**
 * Whether a click landed on the grid's own element rather than on something inside it, which is what clears the selection.
 * Always `false` when `multiSelect` is off.
 */
export function isBackgroundClick(multiSelect: boolean, target: EventTarget | null, currentTarget: EventTarget | null): boolean {
  return multiSelect && target === currentTarget;
}
