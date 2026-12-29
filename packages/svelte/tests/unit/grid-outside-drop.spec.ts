/** Dropping from outside the grid: accepting a drag, the preview cell, the dropped item, and attaching and detaching the listeners. */
import { describe, expect, it, vi } from 'vitest';
import {
  OUTSIDE_DROP_PLACEHOLDER_ID,
  buildOutsideDropItem,
  createOutsideDropController,
  isOutsideDropAccepted,
  outsideDropPosition,
} from '../../src/components/Grid/grid-outside-drop';
import type { IOutsideDropHost, IOutsideDropSettings } from '../../src/components/Grid/grid-outside-drop';

const settings = (overrides: Partial<IOutsideDropSettings> = {}): IOutsideDropSettings => ({
  colNum: 12,
  rowHeight: 100,
  margin: [10, 10],
  containerWidth: 1210,
  outsideDropWidth: 2,
  outsideDropHeight: 2,
  rtl: false,
  ...overrides,
});
const rect = { left: 100, right: 1310, top: 50 };
const at = (clientX: number, clientY: number) => ({ clientX, clientY, rect });

describe('outsideDropPosition', () => {
  it('rounds to the nearest cell', () => {
    expect(outsideDropPosition(at(100 + 10, 50 + 10), settings())).toEqual({ x: 0, y: 0 });
    expect(outsideDropPosition(at(100 + 10 + 200, 50 + 10 + 220), settings())).toEqual({ x: 2, y: 2 });
    expect(outsideDropPosition(at(100 + 10 + 149, 50 + 10 + 54), settings())).toEqual({ x: 1, y: 0 });
    expect(outsideDropPosition(at(100 + 10 + 150, 50 + 10 + 55), settings())).toEqual({ x: 2, y: 1 });
  });

  it('keeps the item inside the columns, so it still fits', () => {
    expect(outsideDropPosition(at(5000, 50), settings())).toEqual({ x: 10, y: 0 });
  });

  it('never goes left of column 0 or above row 0', () => {
    expect(outsideDropPosition(at(-500, -500), settings())).toEqual({ x: 0, y: 0 });
  });

  it('keeps the item within maxRows', () => {
    expect(outsideDropPosition(at(110, 5000), settings({ maxRows: 6 }))).toEqual({ x: 0, y: 4 });
  });

  it('has no row limit by default', () => {
    expect(outsideDropPosition(at(110, 50 + 10 + 110 * 40), settings()).y).toBe(40);
  });

  it('counts columns from the right when mirrored', () => {
    expect(outsideDropPosition(at(1310 - 10, 60), settings({ rtl: true }))).toEqual({ x: 0, y: 0 });
    expect(outsideDropPosition(at(1310 - 10 - 200, 60), settings({ rtl: true })).x).toBe(2);
  });
});

describe('isOutsideDropAccepted', () => {
  it('accepts everything without a filter', () => {
    expect(isOutsideDropAccepted(null, null)).toBe(true);
    expect(isOutsideDropAccepted(undefined, null)).toBe(true);
  });

  it('asks the filter, passing the data transfer', () => {
    const transfer = {} as DataTransfer;
    const filter = vi.fn(() => false);
    expect(isOutsideDropAccepted(filter, transfer)).toBe(false);
    expect(filter).toHaveBeenCalledWith(transfer);
    expect(isOutsideDropAccepted(() => true, null)).toBe(true);
  });
});

describe('buildOutsideDropItem', () => {
  const drop = { x: 3, y: 4, w: 2, h: 2 };

  it('spreads the payload and lets the drop decide place and size', () => {
    expect(buildOutsideDropItem({ i: 'n', x: 0, y: 0, w: 9, h: 9, label: 'hi' }, drop)).toEqual({ i: 'n', x: 3, y: 4, w: 2, h: 2, label: 'hi' });
  });

  it('accepts a numeric id', () => {
    expect(buildOutsideDropItem({ i: 5 }, drop)?.i).toBe(5);
  });

  it.each([null, undefined, 'text', 4, true, [], [{ i: 'a' }], {}, { i: null }, { i: {} }, { id: 'a' }])('ignores the payload %j', payload => {
    expect(buildOutsideDropItem(payload, drop)).toBeNull();
  });
});

describe('createOutsideDropController', () => {
  const transfer = { name: 'transfer' } as unknown as DataTransfer;

  function setup(overrides: Partial<IOutsideDropHost> = {}) {
    const previews: unknown[] = [];
    const drops: unknown[] = [];
    const host: IOutsideDropHost = {
      settings: () => settings(),
      accept: () => null,
      rect: () => rect,
      onPreview: box => previews.push(box),
      onDrop: drop => drops.push(drop),
      ...overrides,
    };
    const element = document.createElement('div');
    const controller = createOutsideDropController(host);
    controller.attach(element);
    previews.length = 0;
    return { element, controller, previews, drops };
  }

  /** Dispatches a drag event with the fields the controller reads. */
  function fire(element: HTMLElement, type: string, clientX = 110, clientY = 60): Event {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.assign(event, { clientX, clientY, dataTransfer: transfer });
    element.dispatchEvent(event);
    return event;
  }

  it('shows the preview at the cell under the pointer while dragging over', () => {
    const { element, previews } = setup();
    const event = fire(element, 'dragover', 110 + 200, 60 + 220);
    expect(event.defaultPrevented).toBe(true);
    expect(previews).toEqual([{ x: 2, y: 2, w: 2, h: 2 }]);
  });

  it('keeps the preview until the last of several nested enters has left', () => {
    const { element, previews } = setup();
    fire(element, 'dragenter');
    fire(element, 'dragenter');
    fire(element, 'dragleave');
    expect(previews).toEqual([]);
    fire(element, 'dragleave');
    expect(previews).toEqual([null]);
  });

  it('never counts below zero', () => {
    const { element, previews } = setup();
    fire(element, 'dragleave');
    fire(element, 'dragleave');
    fire(element, 'dragenter');
    fire(element, 'dragleave');
    expect(previews).toEqual([null, null, null]);
  });

  it('reports the drop with its cell, size and data, and removes the preview', () => {
    const { element, previews, drops } = setup();
    const event = fire(element, 'drop', 110 + 200, 60 + 220);
    expect(event.defaultPrevented).toBe(true);
    expect(drops).toEqual([{ x: 2, y: 2, w: 2, h: 2, dataTransfer: transfer }]);
    expect(previews).toEqual([null]);
  });

  it('resets the enter count on a drop', () => {
    const { element, previews } = setup();
    fire(element, 'dragenter');
    fire(element, 'dragenter');
    fire(element, 'drop');
    previews.length = 0;
    fire(element, 'dragenter');
    fire(element, 'dragleave');
    expect(previews).toEqual([null]);
  });

  it('leaves a drag that is not accepted alone', () => {
    const { element, previews, drops } = setup({ accept: () => () => false });
    expect(fire(element, 'dragenter').defaultPrevented).toBe(false);
    expect(fire(element, 'dragover').defaultPrevented).toBe(false);
    expect(fire(element, 'drop').defaultPrevented).toBe(false);
    expect(previews).toEqual([]);
    expect(drops).toEqual([]);
  });

  it('prevents the default of a dragenter it accepts', () => {
    const { element } = setup();
    expect(fire(element, 'dragenter').defaultPrevented).toBe(true);
  });

  it('reads the settings and the filter when an event arrives', () => {
    let accepting = false;
    let width = 2;
    const { element, drops } = setup({ accept: () => () => accepting, settings: () => settings({ outsideDropWidth: width }) });
    fire(element, 'drop');
    expect(drops).toEqual([]);
    accepting = true;
    width = 3;
    fire(element, 'drop');
    expect(drops).toMatchObject([{ w: 3 }]);
  });

  it('stops listening and removes the preview on detach', () => {
    const { element, controller, previews, drops } = setup();
    controller.detach();
    expect(previews).toEqual([null]);
    fire(element, 'dragover');
    fire(element, 'drop');
    expect(previews).toEqual([null]);
    expect(drops).toEqual([]);
  });

  it('stops listening to dragenter and dragleave on detach', () => {
    const { element, controller, previews } = setup();
    controller.detach();
    previews.length = 0;
    expect(fire(element, 'dragenter').defaultPrevented).toBe(false);
    fire(element, 'dragleave');
    expect(previews).toEqual([]);
  });

  it('can detach twice, and attach again', () => {
    const { element, controller, drops } = setup();
    controller.detach();
    expect(() => controller.detach()).not.toThrow();
    controller.attach(element);
    fire(element, 'drop');
    expect(drops).toHaveLength(1);
  });

  it('listens to one element at a time', () => {
    const { controller, drops } = setup();
    const other = document.createElement('div');
    controller.attach(other);
    fire(other, 'drop');
    expect(drops).toHaveLength(1);
  });

  it('uses a fixed id for the preview', () => {
    expect(OUTSIDE_DROP_PLACEHOLDER_ID).toBe('__outside_drop_placeholder__');
  });
});
