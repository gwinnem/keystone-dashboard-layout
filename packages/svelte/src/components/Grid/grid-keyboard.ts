import { isEditableTarget } from './grid-maximize';

/** What an arrow key does to an item: moves it to a new cell, or resizes it. */
export type TKeyboardStep = { kind: 'move'; x: number; y: number } | { kind: 'resize'; w: number; h: number };

/** The parts of a keyboard event the item reads; a real `KeyboardEvent` satisfies it. */
export interface IItemKeyEvent {
  key: string;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  target: EventTarget | null;
}

/** The item as it stands: its box in grid units and the size limits that apply to it. */
export interface IKeyboardItemBox {
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  maxW?: number;
  minH?: number;
  maxH?: number;
}

/** What decides whether, and how far, an item can move or resize. */
export interface IKeyboardSettings {
  /** The number of columns. */
  colNum: number;
  /** The most rows the grid may hold (`Infinity` for no limit). */
  maxRows: number;
  /** Whether the item is drawn right to left; the horizontal arrows then follow the visual direction. */
  rtl: boolean;
  /** Whether the item may be moved. */
  isDraggable: boolean;
  /** Whether the item may be resized. */
  isResizable: boolean;
}

/** The outcome of a key press on an item. */
export interface IKeyboardOutcome {
  /** Whether the item took the key, so the browser's own use of it (scrolling) must be prevented. */
  handled: boolean;
  /** What to do, or `null` when the key changes nothing (the item is already against a bound or a limit). */
  step: TKeyboardStep | null;
}

/** The modifier keys a click carries to the grid's selection; a key press that selects passes its own along, so it reads like the click. */
export interface ISelectionKeyModifiers {
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
}

/** The parts of a keyboard event that decide whether the Escape key clears the selection. */
export interface IEscapeKeyEvent {
  key: string;
  defaultPrevented: boolean;
  target: EventTarget | null;
}

/** One grid unit per key press, in either axis. */
const STEP = 1;

const DELTAS: Record<string, [number, number]> = {
  ArrowDown: [0, STEP],
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, -STEP],
};

/** The value kept between a lower and an upper bound; the lower bound wins when they cross. */
function bound(value: number, lower: number, upper: number): number {
  return Math.max(Math.min(value, upper), lower);
}

/**
 * Whether a key press selects the item, and with which modifiers. Space and Enter on the item itself do what a click does: a plain press
 * selects only this item, Shift extends a range, Ctrl or Cmd toggles it, so everything the pointer can do to the selection can be done
 * from the keyboard. Only with `multiSelect` on; a press that lands on something inside the item (its buttons, a field) is that
 * element's own, and Alt is left to the browser and the system.
 *
 * @param event The key press.
 * @param multiSelect Whether the grid selects at all.
 * @param item The item's own element; a press whose target is anything else is not a selection press.
 * @returns The modifiers to report as the click, or `null` when the key does not select.
 */
export function resolveSelectionKey(event: IItemKeyEvent, multiSelect: boolean, item: EventTarget | null): ISelectionKeyModifiers | null {
  if(!multiSelect || event.altKey || event.target !== item || (event.key !== ' ' && event.key !== 'Enter')) {
    return null;
  }
  return { ctrlKey: event.ctrlKey, metaKey: event.metaKey, shiftKey: event.shiftKey };
}

/**
 * Whether the Escape key clears the selection: the keyboard equivalent of a click on the grid's background. Only with `multiSelect` on
 * and something selected, when nobody has handled the key already (a maximized item that Escape restores keeps the selection), and
 * never from a text field, where Escape belongs to the field.
 */
export function shouldClearSelection(event: IEscapeKeyEvent, multiSelect: boolean, hasSelection: boolean): boolean {
  return event.key === 'Escape' && multiSelect && hasSelection && !event.defaultPrevented && !isEditableTarget(event.target);
}

/**
 * What a key press on a focused item asks for. Arrow keys move the item by one cell; Shift with an arrow resizes it by one cell.
 * The item stays inside the columns and the row limit, and a resize respects its size limits. A move into another item is not
 * decided here: the grid resolves collisions the same way it does for a pointer drag.
 *
 * Keys with Ctrl, Alt or Meta are left alone, since browsers, operating systems and screen readers use those with the arrows, and so
 * are keys typed into a field inside the item. A key the item may not act on (a resize of an item that cannot be resized) is not
 * handled either.
 */
export function resolveKeyboardStep(event: IItemKeyEvent, box: IKeyboardItemBox, settings: IKeyboardSettings): IKeyboardOutcome {
  const none: IKeyboardOutcome = { handled: false, step: null };
  const delta = DELTAS[event.key];
  if(!delta || event.ctrlKey || event.altKey || event.metaKey || isEditableTarget(event.target)) {
    return none;
  }
  // An item drawn right to left grows its `x` towards the visual left, so the physical key is flipped to move it the way it points.
  const dx = settings.rtl ? -delta[0] : delta[0];
  const dy = delta[1];

  if(event.shiftKey) {
    if(!settings.isResizable) {
      return none;
    }
    const w = bound(box.w + dx, box.minW ?? 1, Math.min(settings.colNum - box.x, box.maxW ?? Infinity));
    const h = bound(box.h + dy, box.minH ?? 1, Math.min(settings.maxRows - box.y, box.maxH ?? Infinity));
    return { handled: true, step: w === box.w && h === box.h ? null : { kind: 'resize', w, h } };
  }

  if(!settings.isDraggable) {
    return none;
  }
  const x = bound(box.x + dx, 0, settings.colNum - box.w);
  const y = bound(box.y + dy, 0, settings.maxRows - box.h);
  return { handled: true, step: x === box.x && y === box.y ? null : { kind: 'move', x, y } };
}
