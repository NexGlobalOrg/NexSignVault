import { useEffect } from "react";

/**
 * Starts a collection request and cancels it when its query changes.
 *
 * @remarks
 * Callers provide a stable callback bound to the current query scope.
 *
 * @param reload - Collection operation accepting a cancellation signal.
 *
 * @returns Nothing; the effect owns the request lifetime.
 *
 */
export function useAbortableReload(
  reload: (signal: AbortSignal) => Promise<void>,
) {
  useEffect(() => {
    const controller = new AbortController();
    void reload(controller.signal);
    return () => {
      controller.abort();
    };
  }, [reload]);
}
