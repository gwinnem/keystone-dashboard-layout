/**
 * Unit tests for the keyboard helpers: move and resize steps, selection keys and clearing selection.
 */
import { describe, expect, it } from 'vitest';
import { resolveKeyboardStep, resolveSelectionKey, shouldClearSelection } from '../../src/components/Grid/grid-keyboard';
import type { IItemKeyEvent, IKeyboardItemBox, IKeyboardSettings } from '../../src/components/Grid/grid-keyboard';

const box = (overrides: Partial<IKeyboardItemBox> = {}): IKeyboardItemBox => ({ x: 2, y: 1, w: 3, h: 2, ...overrides });
const settings = (overrides: Partial<IKeyboardSettings> = {}): IKeyboardSettings => ({ colNum: 12, maxRows: Infinity, rtl: false, isDraggable: true, isResizable: true, ...overrides });
const key = (name: string, overrides: Partial<IItemKeyEvent> = {}): IItemKeyEvent => ({ key: name, ctrlKey: false, altKey: false, metaKey: false, shiftKey: false, target: null, ...overrides });

describe('resolveKeyboardStep: moving', () => {
  it.each([
    ['ArrowRight', { x: 3, y: 1 }],
    ['ArrowLeft', { x: 1, y: 1 }],
    ['ArrowDown', { x: 2, y: 2 }],
    ['ArrowUp', { x: 2, y: 0 }],
  ])('%s moves one cell', (name, to) => {
    expect(resolveKeyboardStep(key(name), box(), settings())).toEqual({ handled: true, step: { kind: 'move', ...to } });
  });

  it('follows the visual direction when drawn right to left', () => {
    expect(resolveKeyboardStep(key('ArrowRight'), box(), settings({ rtl: true }))).toEqual({ handled: true, step: { kind: 'move', x: 1, y: 1 } });
    expect(resolveKeyboardStep(key('ArrowLeft'), box(), settings({ rtl: true }))).toEqual({ handled: true, step: { kind: 'move', x: 3, y: 1 } });
  });

  it('does not flip the vertical arrows when drawn right to left', () => {
    expect(resolveKeyboardStep(key('ArrowDown'), box(), settings({ rtl: true }))).toEqual({ handled: true, step: { kind: 'move', x: 2, y: 2 } });
  });

  it('takes the key but changes nothing at the left and top edges', () => {
    expect(resolveKeyboardStep(key('ArrowLeft'), box({ x: 0 }), settings())).toEqual({ handled: true, step: null });
    expect(resolveKeyboardStep(key('ArrowUp'), box({ y: 0 }), settings())).toEqual({ handled: true, step: null });
  });

  it('stops at the right edge, counting the item width', () => {
    expect(resolveKeyboardStep(key('ArrowRight'), box({ x: 9 }), settings())).toEqual({ handled: true, step: null });
    expect(resolveKeyboardStep(key('ArrowRight'), box({ x: 8 }), settings())).toEqual({ handled: true, step: { kind: 'move', x: 9, y: 1 } });
  });

  it('stops at the row limit, counting the item height', () => {
    expect(resolveKeyboardStep(key('ArrowDown'), box({ y: 1, h: 2 }), settings({ maxRows: 3 }))).toEqual({ handled: true, step: null });
    expect(resolveKeyboardStep(key('ArrowDown'), box({ y: 0, h: 2 }), settings({ maxRows: 3 }))).toEqual({ handled: true, step: { kind: 'move', x: 2, y: 1 } });
  });

  it('leaves the key alone for an item that cannot be moved', () => {
    expect(resolveKeyboardStep(key('ArrowRight'), box(), settings({ isDraggable: false }))).toEqual({ handled: false, step: null });
  });
});

describe('resolveKeyboardStep: resizing', () => {
  it.each([
    ['ArrowRight', { w: 4, h: 2 }],
    ['ArrowLeft', { w: 2, h: 2 }],
    ['ArrowDown', { w: 3, h: 3 }],
    ['ArrowUp', { w: 3, h: 1 }],
  ])('Shift+%s resizes by one cell', (name, to) => {
    expect(resolveKeyboardStep(key(name, { shiftKey: true }), box(), settings())).toEqual({ handled: true, step: { kind: 'resize', ...to } });
  });

  it('grows towards the visual direction when drawn right to left', () => {
    expect(resolveKeyboardStep(key('ArrowRight', { shiftKey: true }), box(), settings({ rtl: true }))).toEqual({ handled: true, step: { kind: 'resize', w: 2, h: 2 } });
  });

  it('never goes below one cell, or the item minimum', () => {
    expect(resolveKeyboardStep(key('ArrowLeft', { shiftKey: true }), box({ w: 1 }), settings())).toEqual({ handled: true, step: null });
    expect(resolveKeyboardStep(key('ArrowUp', { shiftKey: true }), box({ h: 1 }), settings())).toEqual({ handled: true, step: null });
    expect(resolveKeyboardStep(key('ArrowLeft', { shiftKey: true }), box({ minW: 3 }), settings())).toEqual({ handled: true, step: null });
    expect(resolveKeyboardStep(key('ArrowUp', { shiftKey: true }), box({ minH: 2 }), settings())).toEqual({ handled: true, step: null });
  });

  it('never goes above the item maximum', () => {
    expect(resolveKeyboardStep(key('ArrowRight', { shiftKey: true }), box({ maxW: 3 }), settings())).toEqual({ handled: true, step: null });
    expect(resolveKeyboardStep(key('ArrowDown', { shiftKey: true }), box({ maxH: 2 }), settings())).toEqual({ handled: true, step: null });
  });

  it('stays inside the columns and the row limit', () => {
    expect(resolveKeyboardStep(key('ArrowRight', { shiftKey: true }), box({ x: 9 }), settings())).toEqual({ handled: true, step: null });
    expect(resolveKeyboardStep(key('ArrowRight', { shiftKey: true }), box({ x: 8 }), settings())).toEqual({ handled: true, step: { kind: 'resize', w: 4, h: 2 } });
    expect(resolveKeyboardStep(key('ArrowDown', { shiftKey: true }), box({ y: 1, h: 2 }), settings({ maxRows: 3 }))).toEqual({ handled: true, step: null });
    expect(resolveKeyboardStep(key('ArrowDown', { shiftKey: true }), box({ y: 1, h: 1 }), settings({ maxRows: 3 }))).toEqual({ handled: true, step: { kind: 'resize', w: 3, h: 2 } });
  });

  it('leaves the key alone for an item that cannot be resized, even when it can be moved', () => {
    expect(resolveKeyboardStep(key('ArrowRight', { shiftKey: true }), box(), settings({ isResizable: false }))).toEqual({ handled: false, step: null });
  });

  it('still moves an item that cannot be resized with a plain arrow', () => {
    expect(resolveKeyboardStep(key('ArrowRight'), box(), settings({ isResizable: false })).handled).toBe(true);
  });
});

describe('resolveKeyboardStep: keys that are not for the item', () => {
  const none = { handled: false, step: null };

  it('ignores other keys', () => {
    expect(resolveKeyboardStep(key('a'), box(), settings())).toEqual(none);
    expect(resolveKeyboardStep(key('Enter'), box(), settings())).toEqual(none);
    expect(resolveKeyboardStep(key('Escape'), box(), settings())).toEqual(none);
  });

  it.each([['ctrlKey'], ['altKey'], ['metaKey']])('ignores an arrow with %s held, so system and screen reader shortcuts pass through', modifier => {
    expect(resolveKeyboardStep(key('ArrowRight', { [modifier]: true }), box(), settings())).toEqual(none);
    expect(resolveKeyboardStep(key('ArrowRight', { [modifier]: true, shiftKey: true }), box(), settings())).toEqual(none);
  });

  it('ignores arrows typed into a field inside the item', () => {
    expect(resolveKeyboardStep(key('ArrowRight', { target: document.createElement('input') }), box(), settings())).toEqual(none);
    expect(resolveKeyboardStep(key('ArrowRight', { target: document.createElement('textarea') }), box(), settings())).toEqual(none);
  });

  it('takes arrows from a non-editable element inside the item', () => {
    expect(resolveKeyboardStep(key('ArrowRight', { target: document.createElement('div') }), box(), settings()).handled).toBe(true);
  });
});

describe('resolveSelectionKey', () => {
  const element = document.createElement('div');
  const onItem = (name: string, overrides: Partial<IItemKeyEvent> = {}): IItemKeyEvent => key(name, { target: element, ...overrides });

  it.each([[' '], ['Enter']])('selects with %j pressed on the item, passing the modifiers along as a click would', name => {
    expect(resolveSelectionKey(onItem(name), true, element)).toEqual({ ctrlKey: false, metaKey: false, shiftKey: false });
    expect(resolveSelectionKey(onItem(name, { shiftKey: true }), true, element)).toEqual({ ctrlKey: false, metaKey: false, shiftKey: true });
    expect(resolveSelectionKey(onItem(name, { ctrlKey: true }), true, element)).toEqual({ ctrlKey: true, metaKey: false, shiftKey: false });
    expect(resolveSelectionKey(onItem(name, { metaKey: true }), true, element)).toEqual({ ctrlKey: false, metaKey: true, shiftKey: false });
  });

  it('does nothing while multiSelect is off', () => {
    expect(resolveSelectionKey(onItem(' '), false, element)).toBeNull();
    expect(resolveSelectionKey(onItem('Enter'), false, element)).toBeNull();
  });

  it('leaves Alt to the browser and the system', () => {
    expect(resolveSelectionKey(onItem(' ', { altKey: true }), true, element)).toBeNull();
  });

  it('leaves a press that landed inside the item, or on null, to that element', () => {
    expect(resolveSelectionKey(key(' ', { target: document.createElement('button') }), true, element)).toBeNull();
    expect(resolveSelectionKey(key(' ', { target: document.createElement('input') }), true, element)).toBeNull();
    expect(resolveSelectionKey(key(' ', { target: null }), true, element)).toBeNull();
  });

  it('ignores other keys, including a space typed as a word', () => {
    expect(resolveSelectionKey(onItem('a'), true, element)).toBeNull();
    expect(resolveSelectionKey(onItem('Escape'), true, element)).toBeNull();
    expect(resolveSelectionKey(onItem('ArrowRight'), true, element)).toBeNull();
    expect(resolveSelectionKey(onItem('Spacebar'), true, element)).toBeNull();
  });
});

describe('shouldClearSelection', () => {
  const escape = (overrides: Partial<{ key: string; defaultPrevented: boolean; target: EventTarget | null }> = {}): { key: string; defaultPrevented: boolean; target: EventTarget | null } => ({
    key: 'Escape',
    defaultPrevented: false,
    target: null,
    ...overrides,
  });

  it('clears on Escape when something is selected', () => {
    expect(shouldClearSelection(escape(), true, true)).toBe(true);
    expect(shouldClearSelection(escape({ target: document.createElement('div') }), true, true)).toBe(true);
  });

  it('does nothing without multiSelect, without a selection, or for another key', () => {
    expect(shouldClearSelection(escape(), false, true)).toBe(false);
    expect(shouldClearSelection(escape(), true, false)).toBe(false);
    expect(shouldClearSelection(escape({ key: 'Enter' }), true, true)).toBe(false);
  });

  it('leaves a key somebody already handled, and a text field, alone', () => {
    expect(shouldClearSelection(escape({ defaultPrevented: true }), true, true)).toBe(false);
    expect(shouldClearSelection(escape({ target: document.createElement('input') }), true, true)).toBe(false);
  });
});
