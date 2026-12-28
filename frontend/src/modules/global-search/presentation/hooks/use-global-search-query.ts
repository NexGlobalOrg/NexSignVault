import { hashKey, useQuery } from "@tanstack/react-query";

import type {
  GlobalSearchQuery,
  GlobalSearchResponse,
} from "@nexsignvault/validation/search";

import {
  GlobalSearchQueryError,
  globalSearchQueryKeys,
  type GlobalSearchPort,
} from "@/modules/global-search/application/index.js";
import {
  frontendErrorCodes,
  type ApiErrorCode,
} from "@/shared/errors/client-error-codes.js";
import { useQueryRetryFeedback } from "@/shared/hooks/use-query-retry-feedback.js";

/**
 * Loads workspace-scoped global search through its application port.
 *
 * @remarks
 * React Query owns request cancellation and cache identity.
 *
 * @param options - Workspace, normalized query, enable state, and search port.
 *
 * @param options.enabled - Whether the current query is open, settled, and long enough.
 *
 * @param options.query - Normalized parameters used in the request and cache key.
 *
 * @param options.search - Application port that performs the validated API request.
 *
 * @param options.workspaceId - Workspace cache scope.
 *
 * @returns Current response, error code, request state, and retry callback.
 *
 */
export function useGlobalSearchQuery({
  enabled,
  query,
  search,
  workspaceId,
}: {
  /**
   * Whether the current query is open, settled, and long enough.
   *
   * @remarks
   *
   * Disabled queries do not reach the application search port.
   *
   */
  readonly enabled: boolean;
  /**
   * Normalized query parameters used for the request and cache key.
   *
   * @remarks
   *
   * The same value keys the workspace-scoped cache entry.
   *
   */
  readonly query: GlobalSearchQuery;
  /**
   * Application port that performs the validated API request.
   *
   * @remarks
   *
   * The port validates transport responses before returning them.
   *
   */
  readonly search: GlobalSearchPort["search"];
  /**
   * Workspace cache scope.
   *
   * @remarks
   *
   * Distinct workspaces do not share cached search responses.
   *
   */
  readonly workspaceId: string;
}): {
  /**
   * Validated search response for the current cache key.
   *
   * @remarks
   * It remains undefined until the endpoint returns a valid response.
   *
   */
  readonly data: GlobalSearchResponse | undefined;
  /**
   * Normalized application error code, if the request failed.
   *
   * @remarks
   * Unexpected errors are logged and mapped to the stable unknown code.
   *
   */
  readonly errorCode: ApiErrorCode | undefined;
  /**
   * Whether the active request failed.
   *
   * @remarks
   * The returned error code selects the localized recovery state.
   *
   */
  readonly isError: boolean;
  /**
   * Whether the current query is fetching.
   *
   * @remarks
   * This can be true during background refetches.
   *
   */
  readonly isFetching: boolean;
  /**
   * Whether the current failed search is being explicitly retried.
   *
   * @remarks
   * The prior error stays visible until this attempt settles.
   *
   */
  readonly isRetrying: boolean;
  /**
   * Retries the current query without changing its key.
   *
   * @remarks
   * The callback does not throw asynchronous errors into the render path.
   *
   */
  readonly retry: () => void;
} {
  const queryKey = globalSearchQueryKeys.search(workspaceId, query);
  const searchQuery = useQuery({
    enabled,
    queryKey,
    queryFn: ({ signal }) => search(query, signal),
  });
  let errorCode: ApiErrorCode | undefined;

  const searchError = searchQuery.error;
  const isKnownSearchError = searchError instanceof GlobalSearchQueryError;
  const hasUnexpectedSearchError = searchQuery.isError;

  if (isKnownSearchError) {
    errorCode = searchError.failure.errorCode;
  } else if (hasUnexpectedSearchError) {
    console.error("Unexpected global search query failure.", searchQuery.error);
    errorCode = frontendErrorCodes.unknownError;
  }

  const retryFeedback = useQueryRetryFeedback(
    hashKey(queryKey),
    errorCode,
    () => searchQuery.refetch({ cancelRefetch: false }),
  );

  return {
    data: searchQuery.data,
    errorCode: retryFeedback.errorCode,
    isError: searchQuery.isError || retryFeedback.isRetrying,
    isFetching: searchQuery.isFetching,
    isRetrying: retryFeedback.isRetrying,
    retry: retryFeedback.retry,
  };
}
