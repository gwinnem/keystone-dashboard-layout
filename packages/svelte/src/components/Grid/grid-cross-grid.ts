import { cloneLayout, findFirstFitSlot } from 'keystone-dashboard-layout-core';
import type { ECompactType, ICompactor, ICrossGridZone, ILayoutItem, TLayout } from 'keystone-dashboard-layout-core';
import { resolveCompactor } from './grid-layout-state';
import type { TItemId } from './grid-selection';

/** What happened to an item dropped outside its own grid. */
export type TDropOutcome = 'none' | 'accepted' | 'rejected';

/** Looks up the grid under a screen point, other than the one excluded. The registry's `findCrossGridZoneAt` fits this. */
export type TZoneFinder = (x: number, y: number, excludeLayoutId: string) => ICrossGridZone | undefined;

let layoutIdCounter = 0;

/** A new layout id for a grid that was not given one: `kdl-grid-1`, `kdl-grid-2` and so on, never repeated. */
export function generateLayoutId(): string {
  layoutIdCounter += 1;
  return `kdl-grid-${layoutIdCounter}`;
}

/** The on-screen rectangle of an element, or `null` when there is no element. */
export function elementRect(element: Element | null | undefined): DOMRect | null {
  return element ? element.getBoundingClientRect() : null;
}

/**
 * Puts an item dropped from another grid into this one: in the first free place that fits it, then compacted. Nothing is mutated.
 * The item brought along keeps all its fields except its position.
 *
 * @param layout This grid's layout.
 * @param item The dropped item.
 * @param colNum The number of columns.
 * @param compactType How the layout is compacted.
 * @param compactor A custom compactor; it wins over `compactType`.
 * @returns The new layout and the item as placed (after compaction).
 */
export function placeDroppedItem(
  layout: TLayout,
  item: ILayoutItem,
  colNum: number,
  compactType: ECompactType,
  compactor: ICompactor | null | undefined,
): { layout: TLayout; item: ILayoutItem } {
  const slot = findFirstFitSlot(layout, colNum, item.w, item.h);
  const placed: ILayoutItem = { ...item, x: slot.x, y: slot.y };
  const compacted = resolveCompactor(compactType, compactor).compact([...cloneLayout(layout), placed], colNum, { compactType });
  return { layout: compacted, item: compacted.find(entry => entry.i === placed.i) as ILayoutItem };
}

/** The layout without the item with the given id. The input is not mutated. */
export function removeLayoutItem(layout: TLayout, id: TItemId): TLayout {
  return cloneLayout(layout.filter(item => item.i !== id));
}

/**
 * Hands a dragged item to the grid under the pointer, if there is one.
 *
 * - No other grid there: `'none'`, and the item stays where the gesture put it.
 * - A grid that refuses outside drops: it is told (`rejectDrop`) and `'rejected'` comes back; the source keeps the item.
 * - Otherwise the grid takes the item (`acceptDrop`) and `'accepted'` comes back; the caller removes it from its own layout.
 *
 * @param findZone Finds the grid under a point.
 * @param point The pointer position on screen.
 * @param item The item being dragged, at its position in its own grid.
 * @param sourceLayoutId The id of the grid it comes from.
 */
export function routeDrop(findZone: TZoneFinder, point: { x: number; y: number }, item: ILayoutItem, sourceLayoutId: string): TDropOutcome {
  const zone = findZone(point.x, point.y, sourceLayoutId);
  if(!zone) {
    return 'none';
  }
  if(zone.isExternalDropDisabled()) {
    zone.rejectDrop(item.i, sourceLayoutId);
    return 'rejected';
  }
  zone.acceptDrop({ ...item }, sourceLayoutId);
  return 'accepted';
}
