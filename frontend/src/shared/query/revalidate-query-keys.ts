import type { QueryClient, QueryKey } from "@tanstack/react-query";

/**
 * Outcome of revalidating workspace-scoped query key roots.
 *
 * @remarks
 * Failed keys are returned instead of thrown so successful mutation outcomes
 * remain independent from refetch failures.
 *
 */
export interface QueryRevalidationResult {
  /**
   * Query key roots whose invalidation or refetch failed.
   *
   * @remarks
   * Callers can retry only the reported roots without re-running successful
   * invalidations.
   *
   */
  readonly failedQueryKeys: readonly QueryKey[];
}

/**
 * Invalidates and refetches every query matching the supplied key roots.
 *
 * @remarks
 * Each key root is invalidated with refetching enabled. Rejection and errored
 * query states are isolated per root and reported to the caller.
 *
 * @param queryClient - React Query client holding server state.
 *
 * @param queryKeys - Workspace-scoped query key roots to revalidate.
 *
 * @returns Failed query key roots.
 *
 */
export async function revalidateQueryKeys(
  queryClient: QueryClient,
  queryKeys: readonly QueryKey[],
): Promise<QueryRevalidationResult> {
  const outcomes = await Promise.all(
    queryKeys.map(async (queryKey) => {
      let didInvalidationReject = false;
      try {
        await queryClient.invalidateQueries({
          queryKey,
          refetchType: "all",
        });
      } catch {
        didInvalidationReject = true;
      }
      const hasErroredQuery = queryClient
        .getQueryCache()
        .findAll({ queryKey })
        .some((query) => query.state.status === "error");
      return {
        failed: didInvalidationReject || hasErroredQuery,
        queryKey,
      };
    }),
  );
  return {
    failedQueryKeys: outcomes
      .filter((outcome) => outcome.failed)
      .map((outcome) => outcome.queryKey),
  };
}
