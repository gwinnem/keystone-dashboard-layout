/**
 * Unit tests for the maximize state helpers and the grid keyboard shortcuts.
 */
import { describe, expect, it } from 'vitest';
import type { TLayout } from 'keystone-dashboard-layout-core';
import { effectiveMaximized, isEditableTarget, nextMaximized, resolveKeyboardAction } from '../../src/components/Grid/grid-maximize';
import type { IShortcutEvent } from '../../src/components/Grid/grid-maximize';

const layout: TLayout = [{ i: 'a', x: 0, y: 0, w: 1, h: 1 }, { i: 3, x: 1, y: 0, w: 1, h: 1 }];
const key = (k: string, extra: Partial<IShortcutEvent> = {}): IShortcutEvent => ({ key: k, ctrlKey: false, metaKey: false, shiftKey: false, defaultPrevented: false, target: null, ...extra });

describe('effectiveMaximized', () => {
  it('keeps an id the layout has', () => {
    expect(effectiveMaximized(layout, 'a')).toBe('a');
    expect(effectiveMaximized(layout, 3)).toBe(3);
  });

  it('gives null for an id that is gone, null and undefined', () => {
    expect(effectiveMaximized(layout, 'zz')).toBeNull();
    expect(effectiveMaximized(layout, null)).toBeNull();
    expect(effectiveMaximized(layout, undefined)).toBeNull();
  });
});

describe('nextMaximized', () => {
  it('maximizes, and restores when the item is the maximized one', () => {
    expect(nextMaximized(null, 'a')).toBe('a');
    expect(nextMaximized('a', 'a')).toBeNull();
    expect(nextMaximized('a', 'b')).toBe('b');
  });
});

describe('isEditableTarget', () => {
  it('is true for text fields and editable content', () => {
    expect(isEditableTarget(document.createElement('input'))).toBe(true);
    expect(isEditableTarget(document.createElement('textarea'))).toBe(true);
    expect(isEditableTarget(document.createElement('select'))).toBe(true);
    expect(isEditableTarget({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget)).toBe(true);
  });

  it('is false for other elements, for null and for a target without a tag', () => {
    expect(isEditableTarget(document.createElement('div'))).toBe(false);
    expect(isEditableTarget(document.createElement('button'))).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
    expect(isEditableTarget({} as EventTarget)).toBe(false);
    // Without a tag name the target is not an element, whatever else it claims.
    expect(isEditableTarget({ isContentEditable: true } as unknown as EventTarget)).toBe(false);
  });
});

describe('resolveKeyboardAction', () => {
  it('undoes on Ctrl+Z and Cmd+Z, in either case', () => {
    expect(resolveKeyboardAction(key('z', { ctrlKey: true }), true, false)).toBe('undo');
    expect(resolveKeyboardAction(key('Z', { metaKey: true }), true, false)).toBe('undo');
  });

  it('redoes on Ctrl+Shift+Z, Cmd+Shift+Z and Ctrl+Y', () => {
    expect(resolveKeyboardAction(key('z', { ctrlKey: true, shiftKey: true }), true, false)).toBe('redo');
    expect(resolveKeyboardAction(key('Z', { metaKey: true, shiftKey: true }), true, false)).toBe('redo');
    expect(resolveKeyboardAction(key('y', { ctrlKey: true }), true, false)).toBe('redo');
  });

  it('does not treat Cmd+Y as redo', () => {
    expect(resolveKeyboardAction(key('y', { metaKey: true }), true, false)).toBeNull();
  });

  it('ignores the keys without a modifier and other keys', () => {
    expect(resolveKeyboardAction(key('z'), true, false)).toBeNull();
    expect(resolveKeyboardAction(key('y'), true, false)).toBeNull();
    expect(resolveKeyboardAction(key('a', { ctrlKey: true }), true, false)).toBeNull();
  });

  it('ignores undo and redo when undo is off', () => {
    expect(resolveKeyboardAction(key('z', { ctrlKey: true }), false, false)).toBeNull();
  });

  it('leaves undo to a text field', () => {
    expect(resolveKeyboardAction(key('z', { ctrlKey: true, target: document.createElement('input') }), true, false)).toBeNull();
  });

  it('restores on Escape only while maximized and not already handled', () => {
    expect(resolveKeyboardAction(key('Escape'), false, true)).toBe('restore');
    expect(resolveKeyboardAction(key('Escape'), false, false)).toBeNull();
    expect(resolveKeyboardAction(key('Escape', { defaultPrevented: true }), false, true)).toBeNull();
  });

  it('restores on Escape even from a text field', () => {
    expect(resolveKeyboardAction(key('Escape', { target: document.createElement('input') }), false, true)).toBe('restore');
  });
});
