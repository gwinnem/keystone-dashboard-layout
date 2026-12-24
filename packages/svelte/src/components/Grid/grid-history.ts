import { cloneLayout } from 'keystone-dashboard-layout-core';
import type { TLayout } from 'keystone-dashboard-layout-core';

/** The default number of undo steps kept. */
export const DEFAULT_UNDO_HISTORY_LIMIT = 50;

/** The undo and redo stacks of a grid; the most recent entry is last. Snapshots are never shared with the live layout. */
export interface IHistory {
  /** Layouts to go back to. */
  readonly undo: readonly TLayout[];
  /** Layouts to go forward to, filled by an undo and emptied by any new change. */
  readonly redo: readonly TLayout[];
}

/** A history with nothing to undo or redo. */
export const EMPTY_HISTORY: IHistory = { undo: [], redo: [] };

/** The history together with the last layout it has seen, so a change made from outside can be turned into an undo point. */
export interface ITrackedHistory {
  /** The stacks. */
  history: IHistory;
  /** The layout as of the last tracking step; `null` before the first one. */
  snapshot: TLayout | null;
}

/** Serialises a layout for comparison, leaving out the engine's `moved` bookkeeping flag, which says nothing about the content. */
function layoutKey(layout: TLayout): string {
  return JSON.stringify(layout, (key, value: unknown) => (key === 'moved' ? undefined : value));
}

/** Whether two layouts hold the same items with the same content (order, ids, positions, sizes and every other field but `moved`). */
export function sameLayoutContent(a: TLayout, b: TLayout): boolean {
  return layoutKey(a) === layoutKey(b);
}

/**
 * Records `before` as an undo point. Filtering out a change that left the layout as it was is the caller's job (see
 * `sameLayoutContent`). A new point clears the redo stack, and the oldest points are dropped so that no more than `limit` are kept.
 *
 * @param history The history so far.
 * @param before The layout as it stood before the change.
 * @param limit The most undo points to keep; a value below 1 keeps none. It is checked on its own because `slice(-limit)` would
 *   keep everything for a limit between 0 and 1.
 */
export function commitUndoPoint(history: IHistory, before: TLayout, limit: number): IHistory {
  if(limit < 1) {
    return { undo: [], redo: [] };
  }
  const undo = [...history.undo, cloneLayout(before)];
  return { undo: undo.slice(-limit), redo: [] };
}

/** The result of an undo or a redo: the layout to show and the history after the step. */
export interface IHistoryStep {
  /** The layout to put on screen. */
  layout: TLayout;
  /** The history after the step. */
  history: IHistory;
}

/**
 * Takes one step back. The current layout moves onto the redo stack. `null` when there is nothing to undo.
 *
 * @param history The history so far.
 * @param current The layout on screen now.
 */
export function undoStep(history: IHistory, current: TLayout): IHistoryStep | null {
  if(history.undo.length === 0) {
    return null;
  }
  const layout = history.undo[history.undo.length - 1];
  return { layout: cloneLayout(layout), history: { undo: history.undo.slice(0, -1), redo: [...history.redo, cloneLayout(current)] } };
}

/**
 * Takes one step forward again. The current layout moves onto the undo stack. `null` when there is nothing to redo.
 *
 * @param history The history so far.
 * @param current The layout on screen now.
 */
export function redoStep(history: IHistory, current: TLayout): IHistoryStep | null {
  if(history.redo.length === 0) {
    return null;
  }
  const layout = history.redo[history.redo.length - 1];
  return { layout: cloneLayout(layout), history: { undo: [...history.undo, cloneLayout(current)], redo: history.redo.slice(0, -1) } };
}

/** Whether an undo is possible. */
export function canUndo(history: IHistory): boolean {
  return history.undo.length > 0;
}

/** Whether a redo is possible. */
export function canRedo(history: IHistory): boolean {
  return history.redo.length > 0;
}

/**
 * Whether `next` is a different layout rather than an edit of `previous`: the previous one was empty, or the new one has items
 * and none of them is in the previous one. A new layout starts a fresh history.
 */
export function isNewLayout(previous: TLayout, next: TLayout): boolean {
  if(previous.length === 0) {
    return true;
  }
  if(next.length === 0) {
    return false;
  }
  const known = new Set(previous.map(item => item.i));
  return !next.some(item => known.has(item.i));
}

/**
 * Follows the layout and turns every change into an undo point. A new layout (see `isNewLayout`) clears the history instead.
 * The caller does not call this while a gesture is running, so a whole drag or resize ends as one undo point.
 *
 * @param tracked The history and the layout last seen.
 * @param current The layout now.
 * @param limit The most undo points to keep.
 */
export function trackLayoutChange(tracked: ITrackedHistory, current: TLayout, limit: number): ITrackedHistory {
  const { snapshot } = tracked;
  if(snapshot === null) {
    return { history: EMPTY_HISTORY, snapshot: cloneLayout(current) };
  }
  if(sameLayoutContent(snapshot, current)) {
    return tracked;
  }
  if(isNewLayout(snapshot, current)) {
    return { history: EMPTY_HISTORY, snapshot: cloneLayout(current) };
  }
  return { history: commitUndoPoint(tracked.history, snapshot, limit), snapshot: cloneLayout(current) };
}
