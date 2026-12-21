// Global Vitest setup, run once before each test file. Fills the jsdom gaps the other packages' setups also work around.
import { vi } from 'vitest';

/**
 * `ResizeObserver` stand-in. It records every instance and its callback so a spec can fire a resize by hand with
 * `ResizeObserverMock.instances[n].callback([{ target }])`. The list is never reset: Svelte creates its shared observer for
 * `bind:clientWidth` once per module, so clearing it would lose that instance.
 */
class ResizeObserverMock {
  /** Every observer created so far, oldest first. */
  static instances: ResizeObserverMock[] = [];
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
  /** The callback the observer was created with. */
  callback: (entries: unknown[], observer: unknown) => void;

  constructor(callback: (entries: unknown[], observer: unknown) => void) {
    this.callback = callback;
    ResizeObserverMock.instances.push(this);
  }
}
vi.stubGlobal(`ResizeObserver`, ResizeObserverMock);

// Typed loosely on purpose: the DOM typings declare these methods on every Element, so a plain `in` check on `Element.prototype`
// narrows it to `never` and the assignments below would not compile. A spec that runs in the `node` environment (the stylesheet
// spec) has no `Element`, so there is nothing to fill.
if(typeof Element !== `undefined`) {
  const elementPrototype = Element.prototype as unknown as Record<string, unknown>;
  if(!(`setPointerCapture` in elementPrototype)) {
    elementPrototype.setPointerCapture = vi.fn();
    elementPrototype.releasePointerCapture = vi.fn();
    elementPrototype.hasPointerCapture = vi.fn(() => false);
  }
}
