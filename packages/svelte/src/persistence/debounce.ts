/** A function that runs once after a quiet period, however often it is asked to. */
export interface IDebouncer {
  /** Starts (or restarts) the wait; the action runs once the wait has passed without another `schedule`. */
  schedule: () => void;
  /** Drops a pending run. */
  cancel: () => void;
}

/**
 * Collapses a burst of requests into one run of `action`, `waitMs` after the last request.
 *
 * @param action What to run.
 * @param waitMs The quiet period in milliseconds.
 */
export function createDebouncer(action: () => void, waitMs: number): IDebouncer {
  let handle: ReturnType<typeof setTimeout> | undefined;
  const cancel = (): void => {
    clearTimeout(handle);
    handle = undefined;
  };
  return {
    cancel,
    schedule: (): void => {
      cancel();
      handle = setTimeout(() => {
        handle = undefined;
        action();
      }, waitMs);
    },
  };
}
