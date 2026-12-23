import { resolveMaximizedItem } from 'keystone-dashboard-layout-core';
import type { TLayout } from 'keystone-dashboard-layout-core';
import type { TItemId } from './grid-selection';

/** What a key press on the grid asks for. */
export type TKeyboardAction = 'undo' | 'redo' | 'restore';

/** The parts of a keyboard event the shortcuts read; a real `KeyboardEvent` satisfies it. */
export interface IShortcutEvent {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  defaultPrevented: boolean;
  target: EventTarget | null;
}

/**
 * The id that is maximized: the requested one when the layout still has it, otherwise `null`. An id that is gone (the item was
 * removed, a different layout was loaded) therefore cannot leave the grid showing nothing.
 */
export function effectiveMaximized(layout: TLayout, requested: TItemId | null | undefined): TItemId | null {
  return resolveMaximizedItem(layout, requested);
}

/** The next maximized id when the maximize button of `id` is pressed: `null` (restore) if it is the maximized one, else `id`. */
export function nextMaximized(current: TItemId | null, id: TItemId): TItemId | null {
  return current === id ? null : id;
}

/** Whether a key event comes from somewhere text is typed, where Ctrl+Z belongs to the field and not to the grid. */
export function isEditableTarget(target: EventTarget | null): boolean {
  const element = target as { tagName?: string; isContentEditable?: boolean } | null;
  if(element === null || typeof element.tagName !== 'string') {
    return false;
  }
  return element.isContentEditable === true || ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName);
}

/**
 * What a key press asks of the grid, or `null` when nothing.
 *
 * - Ctrl or Cmd + Z: undo; with Shift: redo. Ctrl + Y: redo. Only when `undoEnabled`, and never from a text field.
 * - Escape: restore, only while an item is maximized and nobody has already handled the key.
 */
export function resolveKeyboardAction(event: IShortcutEvent, undoEnabled: boolean, isMaximized: boolean): TKeyboardAction | null {
  if(event.key === 'Escape') {
    return isMaximized && !event.defaultPrevented ? 'restore' : null;
  }
  if(!undoEnabled || isEditableTarget(event.target)) {
    return null;
  }
  const modifier = event.ctrlKey || event.metaKey;
  if(!modifier) {
    return null;
  }
  const key = event.key.toLowerCase();
  if(key === 'z') {
    return event.shiftKey ? 'redo' : 'undo';
  }
  return key === 'y' && event.ctrlKey ? 'redo' : null;
}
