import { hashKey, useQuery } from "@tanstack/react-query";

import type {
  EnvelopeCollection,
  ListEnvelopesQuery,
} from "@nexsignvault/validation/envelopes";

import { envelopeQueryKeys } from "@/app/query/envelope-query-keys.js";
import { EnvelopeListQueryError } from "@/modules/envelopes/application/index.js";
import {
  frontendErrorCodes,
  type ApiErrorCode,
} from "@/shared/errors/client-error-codes.js";
import { useQueryRetryFeedback } from "@/shared/hooks/use-query-retry-feedback.js";

/**
 * Describes values needed to load workspace envelope server state.
 *
 * @remarks
 * The application supplies a normalized query and a port implementation.
 *
 */
interface EnvelopeListQueryOptions {
  /**
   * Workspace-specific cache scope.
   *
   * @remarks
   * This key prevents one workspace's result from replacing another's.
   *
   */
  readonly workspaceId: string;

  /**
   * Normalized filters and pagination requested by the UI.
   *
   * @remarks
   * The value is also part of the cache key.
   *
   */
  readonly query: ListEnvelopesQuery;

  /**
   * Application port that fetches the validated collection.
   *
   * @remarks
   * Infrastructure details are supplied by the composition root.
   *
   */
  readonly list: (
    query: ListEnvelopesQuery,
    signal: AbortSignal,
  ) => Promise<EnvelopeCollection>;

  /**
   * Enables the request for the active consumer.
   *
   * @remarks
   * Disabled queries retain their cache without requesting inactive views.
   *
   */
  readonly enabled?: boolean;
}

/**
 * Resolves the stable code presented for a collection-query failure.
 *
 * @remarks
 * Adapter failures contain normalized errors; unexpected programming errors
 * are logged and surfaced as the generic localized client error.
 *
 * @param error - Error returned by the query function.
 *
 * @returns A stable code from the API or frontend error catalog.
 *
 */
function getEnvelopeListErrorCode(error: unknown): ApiErrorCode {
  const isNormalizedFailure = error instanceof EnvelopeListQueryError;

  if (isNormalizedFailure) {
    return error.failure.errorCode;
  }

  console.error("Unexpected envelope list query failure.", error);
  return frontendErrorCodes.unknownError;
}

/**
 * Extracts query state from an optional validated API collection.
 *
 * @remarks
 * Display formatting is deferred to the presentation boundary.
 *
 * @param collection - Validated response, if the query has succeeded.
 *
 * @returns Validated items, summary counts, and pagination totals.
 *
 */
function getEnvelopeCollectionState(
  collection: EnvelopeCollection | undefined,
) {
  const hasCollection = collection !== undefined;

  if (!hasCollection) {
    return {
      completedCount: 0,
      draftCount: 0,
      envelopes: [],
      page: 1,
      pageCount: 0,
      pendingCount: 0,
      totalItems: 0,
    };
  }

  return {
    completedCount: collection.summary.completed,
    draftCount: collection.summary.draft,
    envelopes: collection.items,
    page: collection.page,
    pageCount: collection.totalPages,
    pendingCount: collection.summary.inProgress,
    totalItems: collection.totalItems,
  };
}

/**
 * Loads a workspace-scoped envelope collection.
 *
 * @remarks
 * Query keys isolate workspace data; validated API items remain unformatted
 * until they reach the presentation boundary.
 *
 * @param root0 - Workspace scope, query, and list port.
 *
 * @param root0.workspaceId - Workspace cache scope.
 *
 * @param root0.query - Normalized filters and pagination.
 *
 * @param root0.list - Application port that fetches the collection.
 *
 * @param root0.enabled - Whether the consumer currently needs the request.
 *
 * @returns Server data, summary counts, and normalized query status.
 *
 */
export function useEnvelopeListQuery({
  workspaceId,
  query,
  list,
  enabled = true,
}: EnvelopeListQueryOptions) {
  const queryKey = envelopeQueryKeys.list(workspaceId, query);
  const queryHash = hashKey(queryKey);
  const envelopeQuery = useQuery({
    queryKey,
    queryFn: ({ signal }) => list(query, signal),
    enabled,
  });
  const isQueryError = envelopeQuery.isError;
  let errorCode: ApiErrorCode | undefined;

  if (isQueryError) {
    errorCode = getEnvelopeListErrorCode(envelopeQuery.error);
  }
  const retryFeedback = useQueryRetryFeedback(queryHash, errorCode, () =>
    envelopeQuery.refetch({ cancelRefetch: false }),
  );

  const hasData = envelopeQuery.data !== undefined;
  const isRetrying = envelopeQuery.failureCount > 0 && envelopeQuery.isFetching;

  return {
    ...getEnvelopeCollectionState(envelopeQuery.data),
    errorCode: retryFeedback.errorCode,
    hasData,
    isFetching: envelopeQuery.isFetching,
    isInitialLoading: envelopeQuery.isLoading,
    isPaused: envelopeQuery.isPaused,
    isPending: envelopeQuery.isPending,
    isQueryError,
    isRetrying,
    retryEnvelopeQuery: retryFeedback.retry,
  };
}
