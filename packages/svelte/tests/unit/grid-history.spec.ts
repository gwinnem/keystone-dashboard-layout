/** Undo and redo history: recording a change as one point, going back and forward, the limit, and what counts as a new layout. */
import { describe, expect, it } from 'vitest';
import type { TLayout } from 'keystone-dashboard-layout-core';
import {
  EMPTY_HISTORY,
  canRedo,
  canUndo,
  commitUndoPoint,
  isNewLayout,
  redoStep,
  sameLayoutContent,
  trackLayoutChange,
  undoStep,
} from '../../src/components/Grid/grid-history';
import type { ITrackedHistory } from '../../src/components/Grid/grid-history';

const at = (x: number, id = 'a'): TLayout => [{ i: id, x, y: 0, w: 1, h: 1 }];

describe('sameLayoutContent', () => {
  it('compares content and ignores the moved flag', () => {
    expect(sameLayoutContent(at(1), at(1))).toBe(true);
    expect(sameLayoutContent([{ i: 'a', x: 1, y: 0, w: 1, h: 1, moved: true }], at(1))).toBe(true);
    expect(sameLayoutContent(at(1), at(2))).toBe(false);
    expect(sameLayoutContent([{ i: 'a', x: 1, y: 0, w: 1, h: 1, isStatic: true }], at(1))).toBe(false);
  });
});

describe('commitUndoPoint', () => {
  it('stores a copy and clears the redo stack', () => {
    const before = at(1);
    const history = commitUndoPoint({ undo: [], redo: [at(9)] }, before, 5);
    expect(history.redo).toEqual([]);
    expect(history.undo).toEqual([at(1)]);
    expect(history.undo[0]).not.toBe(before);
    expect(history.undo[0][0]).not.toBe(before[0]);
  });

  it('drops the oldest point beyond the limit', () => {
    let history = EMPTY_HISTORY;
    for(let x = 0; x < 5; x++) {
      history = commitUndoPoint(history, at(x), 3);
    }
    expect(history.undo.map(layout => layout[0].x)).toEqual([2, 3, 4]);
  });

  it('keeps nothing for a limit below one', () => {
    expect(commitUndoPoint(EMPTY_HISTORY, at(1), 0)).toEqual(EMPTY_HISTORY);
    expect(commitUndoPoint(EMPTY_HISTORY, at(1), -3)).toEqual(EMPTY_HISTORY);
  });

  it('keeps nothing for a limit between zero and one', () => {
    expect(commitUndoPoint(EMPTY_HISTORY, at(1), 0.5)).toEqual(EMPTY_HISTORY);
  });

  it('keeps exactly one point for a limit of one', () => {
    const history = commitUndoPoint(commitUndoPoint(EMPTY_HISTORY, at(1), 1), at(2), 1);
    expect(history.undo).toEqual([at(2)]);
  });
});

describe('undoStep and redoStep', () => {
  it('go back and forward, moving the current layout across', () => {
    const history = { undo: [at(1), at(2)], redo: [] };
    const back = undoStep(history, at(3));
    expect(back?.layout).toEqual(at(2));
    expect(back?.history.undo).toEqual([at(1)]);
    expect(back?.history.redo).toEqual([at(3)]);
    const forward = redoStep(back!.history, at(2));
    expect(forward?.layout).toEqual(at(3));
    expect(forward?.history.undo).toEqual([at(1), at(2)]);
    expect(forward?.history.redo).toEqual([]);
  });

  it('return null when there is nothing to do', () => {
    expect(undoStep(EMPTY_HISTORY, at(1))).toBeNull();
    expect(redoStep(EMPTY_HISTORY, at(1))).toBeNull();
  });

  it('hand out copies', () => {
    const stored = at(1);
    const step = undoStep({ undo: [stored], redo: [] }, at(2));
    expect(step?.layout).not.toBe(stored);
  });

  it('do not change the history they were given', () => {
    const history = { undo: [at(1)], redo: [] as TLayout[] };
    undoStep(history, at(2));
    expect(history.undo).toHaveLength(1);
    expect(history.redo).toHaveLength(0);
  });
});

describe('canUndo and canRedo', () => {
  it('follow the stacks', () => {
    expect(canUndo(EMPTY_HISTORY)).toBe(false);
    expect(canRedo(EMPTY_HISTORY)).toBe(false);
    expect(canUndo({ undo: [at(1)], redo: [] })).toBe(true);
    expect(canRedo({ undo: [], redo: [at(1)] })).toBe(true);
  });
});

describe('isNewLayout', () => {
  it('is true when the previous layout was empty', () => {
    expect(isNewLayout([], at(1))).toBe(true);
    expect(isNewLayout([], [])).toBe(true);
  });

  it('is true when the new layout shares no id with the previous one', () => {
    expect(isNewLayout(at(1, 'a'), at(1, 'b'))).toBe(true);
  });

  it('is false when an id is shared', () => {
    expect(isNewLayout([...at(1, 'a'), ...at(2, 'b')], at(1, 'b'))).toBe(false);
  });

  it('is false when every item was removed', () => {
    expect(isNewLayout(at(1), [])).toBe(false);
  });
});

describe('trackLayoutChange', () => {
  it('takes the first layout as the starting point without an undo point', () => {
    const result = trackLayoutChange({ history: EMPTY_HISTORY, snapshot: null }, at(1), 5);
    expect(result.history).toEqual(EMPTY_HISTORY);
    expect(result.snapshot).toEqual(at(1));
  });

  it('records the layout before a change', () => {
    const tracked = trackLayoutChange({ history: EMPTY_HISTORY, snapshot: at(1) }, at(2), 5);
    expect(tracked.history.undo).toEqual([at(1)]);
    expect(tracked.snapshot).toEqual(at(2));
  });

  it('returns the same object when nothing changed', () => {
    const before = { history: EMPTY_HISTORY, snapshot: at(1) };
    expect(trackLayoutChange(before, at(1), 5)).toBe(before);
  });

  it('starts over for a new layout', () => {
    const tracked = trackLayoutChange({ history: { undo: [at(0)], redo: [] }, snapshot: at(1, 'a') }, at(1, 'z'), 5);
    expect(tracked.history).toEqual(EMPTY_HISTORY);
    expect(tracked.snapshot).toEqual(at(1, 'z'));
  });

  it('treats a layout that grew from an empty one as new', () => {
    const tracked = trackLayoutChange({ history: EMPTY_HISTORY, snapshot: [] }, at(1), 5);
    expect(tracked.history).toEqual(EMPTY_HISTORY);
  });

  it('clears the redo stack on a new change and respects the limit', () => {
    let tracked: ITrackedHistory = { history: { undo: [], redo: [at(9)] }, snapshot: at(0) };
    for(let x = 1; x <= 4; x++) {
      tracked = trackLayoutChange(tracked, at(x), 2);
    }
    expect(tracked.history.redo).toEqual([]);
    expect(tracked.history.undo.map(layout => layout[0].x)).toEqual([2, 3]);
  });
});
