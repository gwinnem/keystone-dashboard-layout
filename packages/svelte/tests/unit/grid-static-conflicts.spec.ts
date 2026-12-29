/** Static items that overlap: finding the pairs, and the warning that names them. */
import { describe, expect, it } from 'vitest';
import type { TLayout } from 'keystone-dashboard-layout-core';
import { findStaticConflicts, staticConflictMessage } from '../../src/components/Grid/grid-static-conflicts';

describe('findStaticConflicts', () => {
  it('finds nothing in an empty layout or with one static item', () => {
    expect(findStaticConflicts([])).toEqual([]);
    expect(findStaticConflicts([{ i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true }])).toEqual([]);
  });

  it('reports two static items that overlap', () => {
    const layout: TLayout = [
      { i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true },
      { i: 'b', x: 1, y: 1, w: 2, h: 2, isStatic: true },
    ];
    expect(findStaticConflicts(layout)).toEqual([{ a: 'a', b: 'b' }]);
  });

  it('does not report items that only touch along an edge', () => {
    const sideBySide: TLayout = [
      { i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true },
      { i: 'b', x: 2, y: 0, w: 2, h: 2, isStatic: true },
    ];
    const stacked: TLayout = [
      { i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true },
      { i: 'b', x: 0, y: 2, w: 2, h: 2, isStatic: true },
    ];
    expect(findStaticConflicts(sideBySide)).toEqual([]);
    expect(findStaticConflicts(stacked)).toEqual([]);
  });

  it('does not report items that are apart in only one direction', () => {
    const layout: TLayout = [
      { i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true },
      { i: 'b', x: 0, y: 5, w: 2, h: 2, isStatic: true },
      { i: 'c', x: 5, y: 0, w: 2, h: 2, isStatic: true },
    ];
    expect(findStaticConflicts(layout)).toEqual([]);
  });

  it('does not report items that touch along an edge when the later one is the left or upper one', () => {
    const rightOf: TLayout = [
      { i: 'a', x: 2, y: 0, w: 2, h: 2, isStatic: true },
      { i: 'b', x: 0, y: 0, w: 2, h: 2, isStatic: true },
    ];
    const below: TLayout = [
      { i: 'a', x: 0, y: 2, w: 2, h: 2, isStatic: true },
      { i: 'b', x: 0, y: 0, w: 2, h: 2, isStatic: true },
    ];
    expect(findStaticConflicts(rightOf)).toEqual([]);
    expect(findStaticConflicts(below)).toEqual([]);
  });

  it('does not report items that are far apart when the later one is the left or upper one', () => {
    const farRight: TLayout = [
      { i: 'a', x: 5, y: 0, w: 2, h: 2, isStatic: true },
      { i: 'b', x: 0, y: 0, w: 2, h: 2, isStatic: true },
    ];
    const farBelow: TLayout = [
      { i: 'a', x: 0, y: 5, w: 2, h: 2, isStatic: true },
      { i: 'b', x: 0, y: 0, w: 2, h: 2, isStatic: true },
    ];
    expect(findStaticConflicts(farRight)).toEqual([]);
    expect(findStaticConflicts(farBelow)).toEqual([]);
  });

  it('reports an overlap whichever item comes first', () => {
    const layout: TLayout = [
      { i: 'a', x: 1, y: 1, w: 2, h: 2, isStatic: true },
      { i: 'b', x: 0, y: 0, w: 2, h: 2, isStatic: true },
    ];
    expect(findStaticConflicts(layout)).toEqual([{ a: 'a', b: 'b' }]);
  });

  it('ignores items that are not static', () => {
    const layout: TLayout = [
      { i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true },
      { i: 'b', x: 0, y: 0, w: 2, h: 2 },
      { i: 'c', x: 0, y: 0, w: 2, h: 2, isStatic: false },
    ];
    expect(findStaticConflicts(layout)).toEqual([]);
  });

  it('reports every overlapping pair, in layout order, with numeric ids', () => {
    const layout: TLayout = [
      { i: 1, x: 0, y: 0, w: 3, h: 3, isStatic: true },
      { i: 2, x: 1, y: 1, w: 1, h: 1, isStatic: true },
      { i: 3, x: 2, y: 2, w: 3, h: 3, isStatic: true },
    ];
    expect(findStaticConflicts(layout)).toEqual([
      { a: 1, b: 2 },
      { a: 1, b: 3 },
    ]);
  });

  it('detects an item fully inside another, and identical boxes', () => {
    expect(findStaticConflicts([
      { i: 'a', x: 0, y: 0, w: 4, h: 4, isStatic: true },
      { i: 'b', x: 1, y: 1, w: 1, h: 1, isStatic: true },
    ])).toHaveLength(1);
    expect(findStaticConflicts([
      { i: 'a', x: 0, y: 0, w: 1, h: 1, isStatic: true },
      { i: 'b', x: 0, y: 0, w: 1, h: 1, isStatic: true },
    ])).toHaveLength(1);
  });

  it('does not mutate the layout', () => {
    const layout: TLayout = [
      { i: 'a', x: 0, y: 0, w: 2, h: 2, isStatic: true },
      { i: 'b', x: 1, y: 1, w: 2, h: 2, isStatic: true },
    ];
    const copy = structuredClone(layout);
    findStaticConflicts(layout);
    expect(layout).toEqual(copy);
  });
});

describe('staticConflictMessage', () => {
  it('is empty when there are no conflicts', () => {
    expect(staticConflictMessage([])).toBe('');
  });

  it('names every conflicting pair', () => {
    const message = staticConflictMessage([{ a: 'a', b: 'b' }, { a: 1, b: 2 }]);
    expect(message).toContain('"a" and "b"');
    expect(message).toContain('"1" and "2"');
    expect(message).toContain('Static items overlap');
  });

  it('gives the exact warning text, with the pairs separated by a comma and a space', () => {
    expect(staticConflictMessage([{ a: 'a', b: 'b' }, { a: 1, b: 2 }])).toBe(
      '[keystone-dashboard-layout] Static items overlap and cannot be moved apart: "a" and "b", "1" and "2".',
    );
  });

  it('is the same text for the same conflicts', () => {
    expect(staticConflictMessage([{ a: 'a', b: 'b' }])).toBe(staticConflictMessage([{ a: 'a', b: 'b' }]));
  });
});
