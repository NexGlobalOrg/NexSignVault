import { useCallback, useLayoutEffect, useRef, useState } from "react";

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
 * Maximum number of recently loaded filter scopes retained per collection.
 *
 * @remarks Search input must not cause unbounded client-side cache growth.
 *
 */
const maximumCachedCollections = 20;

/**
 * Keeps only the most recently stored collection scopes.
 *
 * @remarks Replacing a scope moves it to the end of the bounded cache.
 *
 * @param previous - Previously loaded scopes.
 *
 * @param queryKey - Scope receiving the new result.
 *
 * @param items - Newly loaded records.
 *
 * @typeParam Item - Record type contained in the collection.
 *
 * @returns Updated bounded cache.
 *
 */
function cacheCollection<Item>(
  previous: Record<string, Item[]>,
  queryKey: string,
  items: Item[],
): Record<string, Item[]> {
  return Object.fromEntries([
    ...Object.entries(previous)
      .filter(([key]) => key !== queryKey)
      .slice(-(maximumCachedCollections - 1)),
    [queryKey, items],
  ]);
}

/**
 * Invalidates requests when a query scope changes or unmounts.
 *
 * @remarks Later requests also supersede earlier requests in the same scope.
 *
 * @param queryKey - Active collection scope.
 *
 * @returns Request generation and active scope references.
 *
 */
function useScopeGuard(queryKey: string) {
  const activeKey = useRef(queryKey);
  const requestId = useRef(0);
  useLayoutEffect(() => {
    activeKey.current = queryKey;
    requestId.current += 1;
    return () => {
      requestId.current += 1;
    };
  }, [queryKey]);
  return { activeKey, requestId };
}

/**
 * Checks whether a response still belongs to the latest active request.
 *
 * @remarks An aborted request must never update collection state.
 *
 * @param signal - Request cancellation signal.
 *
 * @param currentId - Latest active request generation.
 *
 * @param responseId - Generation assigned to the response.
 *
 * @returns Whether the response may update the collection.
 *
 */
function isCurrentRequest(
  signal: AbortSignal,
  currentId: number,
  responseId: number,
): boolean {
  return !signal.aborted && currentId === responseId;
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
  const { activeKey, requestId } = useScopeGuard(queryKey);
  const items = collections[queryKey];
  const hasData = items !== undefined;
  const hasError = errorKey === queryKey;
  const reportError = useCallback(() => {
    const isActiveScope = activeKey.current === queryKey;
    if (isActiveScope) setErrorKey(queryKey);
  }, [activeKey, queryKey]);
  const reload = useCallback(
    async (signal = new AbortController().signal) => {
      const isInactiveScope = activeKey.current !== queryKey;
      if (isInactiveScope) return;
      const id = ++requestId.current;
      setIsPending(true);
      setErrorKey(null);
      try {
        const result = await load(signal);
        const isCurrent = isCurrentRequest(signal, requestId.current, id);
        if (isCurrent)
          setCollections((previous) =>
            cacheCollection(previous, queryKey, result.items),
          );
      } catch {
        const isCurrent = isCurrentRequest(signal, requestId.current, id);
        if (isCurrent) reportError();
      } finally {
        const isCurrent = isCurrentRequest(signal, requestId.current, id);
        if (isCurrent) setIsPending(false);
      }
    },
    [activeKey, load, queryKey, reportError, requestId],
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
