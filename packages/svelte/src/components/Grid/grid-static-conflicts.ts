import type { TLayout } from 'keystone-dashboard-layout-core';

/** Two static items that occupy the same cells; neither can be moved, so the grid cannot resolve the overlap. */
export interface IStaticConflict {
  /** Id of the first item, the one earlier in the layout. */
  a: string | number;
  /** Id of the second item. */
  b: string | number;
}

/**
 * Finds every pair of static items whose boxes overlap. Items that only touch along an edge do not overlap. Items that are not
 * static are ignored: the grid can always move those out of the way. Nothing is mutated.
 *
 * @param layout The layout to check.
 * @returns One entry per overlapping pair, in layout order; empty when there is none.
 */
export function findStaticConflicts(layout: TLayout): IStaticConflict[] {
  const statics = layout.filter(item => item.isStatic === true);
  const conflicts: IStaticConflict[] = [];
  statics.forEach((a, index) => {
    // Each item is compared with the ones after it only, so a pair is reported once and an item is never compared with itself.
    for(const b of statics.slice(index + 1)) {
      const overlaps = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      if(overlaps) {
        conflicts.push({ a: a.i, b: b.i });
      }
    }
  });
  return conflicts;
}

/**
 * The warning text for a set of static conflicts, or an empty string when there are none. The text is the same for the same
 * conflicts, so a caller can compare it to avoid reporting the same problem twice.
 */
export function staticConflictMessage(conflicts: IStaticConflict[]): string {
  if(conflicts.length === 0) {
    return '';
  }
  const pairs = conflicts.map(conflict => `"${String(conflict.a)}" and "${String(conflict.b)}"`).join(', ');
  return `[keystone-dashboard-layout] Static items overlap and cannot be moved apart: ${pairs}.`;
}
