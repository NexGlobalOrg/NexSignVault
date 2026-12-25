import { useCallback, useState } from "react";

import { useAbortableReload } from "@/shared/hooks/use-abortable-reload.js";

/**
 * Collection payload returned by a caller-owned list operation.
 *
 * @remarks
 * Item definitions remain in the feature owning the underlying port.
 *
 * @typeParam Item - Record type contained in the collection.
 *
 */
interface CollectionResult<Item> {
  /**
   * Records returned for the requested query scope.
   *
   * @remarks An empty array is a successful, usable result.
   *
   */
  readonly items: Item[];
}

/**
 * Loads and caches collection results by their caller-provided query scope.
 *
 * @remarks
 * Aborted responses never update the cache. Refreshes retain available
 * results, including empty collections, for the same scope.
 *
 * @param queryKey - Workspace and filter identity for the active collection.
 *
 * @param load - Application-port operation accepting a cancellation signal.
 *
 * @typeParam Item - Record type contained in the collection.
 *
 * @returns Scoped collection state, a reload action and error reporter.
 *
 */
export function useScopedCollectionQuery<Item>(
  queryKey: string,
  load: (signal: AbortSignal) => Promise<CollectionResult<Item>>,
) {
  const [collections, setCollections] = useState<Record<string, Item[]>>({});
  const [isPending, setIsPending] = useState(true);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const items = collections[queryKey];
  const hasData = items !== undefined;
  const hasError = errorKey === queryKey;
  const reportError = useCallback(() => {
    setErrorKey(queryKey);
  }, [queryKey]);
  const reload = useCallback(
    async (signal = new AbortController().signal) => {
      setIsPending(true);
      setErrorKey(null);
      try {
        const result = await load(signal);
        const wasRequestAborted = signal.aborted;
        if (!wasRequestAborted)
          setCollections((previous) => ({
            ...previous,
            [queryKey]: result.items,
          }));
      } catch {
        const wasRequestAborted = signal.aborted;
        if (!wasRequestAborted) reportError();
      } finally {
        const wasRequestAborted = signal.aborted;
        if (!wasRequestAborted) setIsPending(false);
      }
    },
    [load, queryKey, reportError],
  );
  useAbortableReload(reload);
  return {
    items: items ?? [],
    isPending: isPending || (!hasData && !hasError),
    hasData,
    hasError,
    reload,
    reportError,
  };
}
