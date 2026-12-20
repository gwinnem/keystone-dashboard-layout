// Global Vitest setup, run once before each test file. Fills the jsdom gaps the other packages' setups also work around.
import { vi } from 'vitest';

class ResizeObserverMock {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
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
