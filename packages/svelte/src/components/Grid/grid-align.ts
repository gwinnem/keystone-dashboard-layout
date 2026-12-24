import { cloneLayout, computeAlignAdjustments, computeDistributeAdjustments, getAllCollisions, getLayoutItem } from 'keystone-dashboard-layout-core';
import type { ICompactor, ECompactType, ILayoutItem, TAlignEdge, TDistributeAxis, TLayout } from 'keystone-dashboard-layout-core';
import { resolveCompactor } from './grid-layout-state';
import type { TItemId } from './grid-selection';

/** The grid settings an align or distribute needs. */
export interface IAlignSettings {
  /** The number of columns. */
  colNum: number;
  /** Whether a move that would land on an item that is not selected is skipped. */
  preventCollision: boolean;
  /** How the layout is compacted afterwards. */
  compactType: ECompactType;
  /** A custom compactor; it wins over `compactType`. */
  compactor: ICompactor | null | undefined;
}

/**
 * Applies per-item adjustments to a copy of the layout, then compacts it. An item that is static is never moved. With
 * `preventCollision` an item whose new place would overlap an item that is not selected stays where it is. Nothing is mutated.
 * Every id in `adjustments` is a selected id, so the item itself, which the new place may overlap, never counts as an obstacle.
 *
 * @returns The new layout, or `null` when no item moved.
 */
function applyAdjustments(
  layout: TLayout,
  selectedIds: readonly TItemId[],
  adjustments: Map<TItemId, { x?: number; y?: number }>,
  settings: IAlignSettings,
): TLayout | null {
  const copy = cloneLayout(layout);
  let moved = false;
  adjustments.forEach((adjustment, id) => {
    const item = getLayoutItem(copy, id);
    if(!item || item.isStatic) {
      return;
    }
    const candidate: ILayoutItem = {
      ...item,
      x: Math.min(Math.max(adjustment.x ?? item.x, 0), Math.max(0, settings.colNum - item.w)),
      y: Math.max(adjustment.y ?? item.y, 0),
    };
    if(settings.preventCollision && getAllCollisions(copy, candidate).some(other => !selectedIds.includes(other.i))) {
      return;
    }
    item.x = candidate.x;
    item.y = candidate.y;
    moved = true;
  });
  if(!moved) {
    return null;
  }
  return resolveCompactor(settings.compactType, settings.compactor).compact(copy, settings.colNum, { compactType: settings.compactType });
}

/**
 * Aligns the selected items to an edge or centre of the first selected item, which never moves. A selection of fewer than two
 * items does nothing: the core adjusts nothing for it, so no item moves and the result is `null`.
 *
 * @param layout The current layout.
 * @param selectedIds The selected ids, the item the others align to first.
 * @param edge Which edge or centre to align to.
 * @param settings The grid settings.
 * @returns The new layout, or `null` when nothing changes.
 */
export function alignSelection(layout: TLayout, selectedIds: readonly TItemId[], edge: TAlignEdge, settings: IAlignSettings): TLayout | null {
  return applyAdjustments(layout, selectedIds, computeAlignAdjustments(layout, [...selectedIds], edge), settings);
}

/**
 * Spaces the selected items evenly along an axis between the two outermost ones, which stay where they are. Fewer than three
 * selected items does nothing: the core adjusts nothing for them, so no item moves and the result is `null`.
 *
 * @param layout The current layout.
 * @param selectedIds The selected ids, in any order.
 * @param axis Which axis to space the items along.
 * @param settings The grid settings.
 * @returns The new layout, or `null` when nothing changes.
 */
export function distributeSelection(layout: TLayout, selectedIds: readonly TItemId[], axis: TDistributeAxis, settings: IAlignSettings): TLayout | null {
  return applyAdjustments(layout, selectedIds, computeDistributeAdjustments(layout, [...selectedIds], axis), settings);
}
