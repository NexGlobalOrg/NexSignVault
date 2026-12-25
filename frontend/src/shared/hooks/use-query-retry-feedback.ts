import { useState } from "react";

import type { ApiErrorCode } from "@/shared/errors/client-error-codes.js";

/**
 * Preserves an explicit retry's error only for its original query identity.
 *
 * @remarks
 * Feedback is removed when that retry settles; a later retry is not cleared by
 * an older promise. The caller owns query cancellation and error normalization.
 *
 * @param queryHash - Stable identity supplied by the query library.
 *
 * @param errorCode - Current normalized query error, if any.
 *
 * @param refetch - Refetch operation that resolves after the query settles.
 *
 * @returns The current error, retry state, and an explicit retry callback.
 *
 */
export function useQueryRetryFeedback(
  queryHash: string,
  errorCode: ApiErrorCode | undefined,
  refetch: () => Promise<unknown>,
) {
  const [feedback, setFeedback] = useState<{
    /**
     * Query identity associated with the error.
     *
     * @remarks
     * Different filters or workspaces must not inherit the message.
     *
     */
    readonly queryHash: string;
    /**
     * Normalized error from the failed query.
     *
     * @remarks
     * Consumers resolve its localized message.
     *
     */
    readonly errorCode: ApiErrorCode;
  }>();
  const isMatchingRetry = feedback?.queryHash === queryHash;
  const retainedError = isMatchingRetry ? feedback.errorCode : undefined;

  /**
   * Refetches while retaining the current query's error until completion.
   *
   * @remarks
   * React Query's refetch result is expected to resolve for query failures.
   *
   * @returns Nothing; the query remains responsible for its result.
   *
   */
  function retry(): void {
    const retryErrorCode = errorCode ?? retainedError;
    const hasErrorCode = retryErrorCode !== undefined;
    const currentRetry = hasErrorCode
      ? { queryHash, errorCode: retryErrorCode }
      : undefined;
    setFeedback(currentRetry);
    void refetch().then(() => {
      setFeedback((current) => {
        const isCurrentRetry = current === currentRetry;
        return isCurrentRetry ? undefined : current;
      });
    });
  }

  return {
    errorCode: errorCode ?? retainedError,
    isRetrying: isMatchingRetry,
    retry,
  };
}
