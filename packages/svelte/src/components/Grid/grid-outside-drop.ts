import { calcColWidth } from 'keystone-dashboard-layout-core';
import type { ILayoutItem, IOutsideItemDropped } from 'keystone-dashboard-layout-core';

/** The id of the live preview shown while something is dragged over the grid from outside. */
export const OUTSIDE_DROP_PLACEHOLDER_ID = '__outside_drop_placeholder__';

/** Where the preview is and how large, in grid units. */
export interface IOutsideDropBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The grid measurements an outside drop position is worked out from. */
export interface IOutsideDropSettings {
  /** The number of columns. */
  colNum: number;
  /** Row height in pixels. */
  rowHeight: number;
  /** `[horizontal, vertical]` margin in pixels. */
  margin: [number, number];
  /** The container width in pixels. */
  containerWidth: number;
  /** The most rows the grid may hold. Left out, there is no limit. */
  maxRows?: number;
  /** The width of a dropped item, in columns. */
  outsideDropWidth: number;
  /** The height of a dropped item, in rows. */
  outsideDropHeight: number;
  /** Whether the grid is mirrored: columns are then counted from the right. */
  rtl: boolean;
}

/** The pointer and the grid's on-screen rectangle. */
export interface IOutsidePointer {
  clientX: number;
  clientY: number;
  /** The grid's rectangle on screen. */
  rect: { left: number; right: number; top: number };
}

/**
 * The cell a pointer is over, for an item of `outsideDropWidth` by `outsideDropHeight` cells: rounded to the nearest cell, and kept
 * inside the columns and between row 0 and `maxRows`. In a mirrored grid the columns are counted from the right.
 */
export function outsideDropPosition(pointer: IOutsidePointer, settings: IOutsideDropSettings): { x: number; y: number } {
  const [marginX, marginY] = settings.margin;
  const colWidth = calcColWidth(settings.containerWidth, marginX, settings.colNum);
  const left = settings.rtl ? pointer.rect.right - pointer.clientX : pointer.clientX - pointer.rect.left;
  const top = pointer.clientY - pointer.rect.top;
  const x = Math.round((left - marginX) / (colWidth + marginX));
  const y = Math.round((top - marginY) / (settings.rowHeight + marginY));
  return {
    x: Math.max(Math.min(x, settings.colNum - settings.outsideDropWidth), 0),
    y: Math.max(Math.min(y, (settings.maxRows ?? Infinity) - settings.outsideDropHeight), 0),
  };
}

/** Whether a drag is accepted: always when there is no `accept` filter, otherwise when the filter says so. */
export function isOutsideDropAccepted(accept: ((dataTransfer: DataTransfer | null) => boolean) | null | undefined, dataTransfer: DataTransfer | null): boolean {
  return accept ? accept(dataTransfer) : true;
}

/**
 * The layout item for a drop, from the payload the drag source attached: the payload's own fields first, then the cell and size
 * the drop resolved to, so the position always wins. The payload must be an object with an `i` (a string or a number); anything
 * else gives `null`, and the drop is ignored.
 */
export function buildOutsideDropItem(payload: unknown, drop: Pick<IOutsideItemDropped, 'x' | 'y' | 'w' | 'h'>): ILayoutItem | null {
  if(typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return null;
  }
  const id = (payload as { i?: unknown }).i;
  if(typeof id !== 'string' && typeof id !== 'number') {
    return null;
  }
  return { ...(payload as object), i: id, x: drop.x, y: drop.y, w: drop.w, h: drop.h } as ILayoutItem;
}

/** What the controller needs from the grid, read fresh on every event so a changed prop takes effect at once. */
export interface IOutsideDropHost {
  /** The current measurements. */
  settings: () => IOutsideDropSettings;
  /** The accept filter, if any. */
  accept: () => ((dataTransfer: DataTransfer | null) => boolean) | null | undefined;
  /** The grid's rectangle on screen. */
  rect: () => { left: number; right: number; top: number };
  /** Called with the preview box while a drag is over the grid, and with `null` when it leaves or drops. */
  onPreview: (box: IOutsideDropBox | null) => void;
  /** Called with the resolved drop. */
  onDrop: (drop: IOutsideItemDropped) => void;
}

/** The four native drag listeners of a grid. */
export interface IOutsideDropController {
  /** Starts listening on an element. */
  attach: (element: HTMLElement) => void;
  /** Stops listening and clears the preview. */
  detach: () => void;
}

/**
 * Listens for a native drag from outside the grid. `dragenter` and `dragleave` bubble from every child, so the number of enters
 * is counted and the preview only goes away when it is back to zero; this keeps it from flickering while the pointer moves
 * over the grid. A drag that is not accepted is left alone, so the browser shows its "not allowed" cursor, and is not counted.
 */
export function createOutsideDropController(host: IOutsideDropHost): IOutsideDropController {
  let element: HTMLElement | null = null;
  let enterCount = 0;

  const accepted = (event: DragEvent): boolean => isOutsideDropAccepted(host.accept(), event.dataTransfer);
  const position = (event: DragEvent): { x: number; y: number } =>
    outsideDropPosition({ clientX: event.clientX, clientY: event.clientY, rect: host.rect() }, host.settings());

  const onEnter = (event: DragEvent): void => {
    if(!accepted(event)) {
      return;
    }
    event.preventDefault();
    enterCount += 1;
  };

  const onOver = (event: DragEvent): void => {
    if(!accepted(event)) {
      return;
    }
    // Without this the browser never treats the grid as a drop target and `drop` does not fire.
    event.preventDefault();
    const settings = host.settings();
    host.onPreview({ ...position(event), w: settings.outsideDropWidth, h: settings.outsideDropHeight });
  };

  const onLeave = (event: DragEvent): void => {
    event.preventDefault();
    enterCount = Math.max(0, enterCount - 1);
    if(enterCount === 0) {
      host.onPreview(null);
    }
  };

  const onDropEvent = (event: DragEvent): void => {
    if(!accepted(event)) {
      return;
    }
    event.preventDefault();
    enterCount = 0;
    host.onPreview(null);
    const settings = host.settings();
    host.onDrop({ ...position(event), w: settings.outsideDropWidth, h: settings.outsideDropHeight, dataTransfer: event.dataTransfer });
  };

  const detach = (): void => {
    if(element) {
      element.removeEventListener('dragenter', onEnter);
      element.removeEventListener('dragover', onOver);
      element.removeEventListener('dragleave', onLeave);
      element.removeEventListener('drop', onDropEvent);
      element = null;
    }
    enterCount = 0;
    host.onPreview(null);
  };

  const attach = (target: HTMLElement): void => {
    detach();
    element = target;
    target.addEventListener('dragenter', onEnter);
    target.addEventListener('dragover', onOver);
    target.addEventListener('dragleave', onLeave);
    target.addEventListener('drop', onDropEvent);
  };

  return { attach, detach };
}
