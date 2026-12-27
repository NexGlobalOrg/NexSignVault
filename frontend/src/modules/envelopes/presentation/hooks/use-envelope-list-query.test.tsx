import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type {
  EnvelopeCollection,
  ListEnvelopesQuery,
} from "@nexsignvault/validation/envelopes";

import { EnvelopeListQueryError } from "@/modules/envelopes/application/index.js";
import { useEnvelopeListQuery } from "@/modules/envelopes/presentation/hooks/use-envelope-list-query.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";

import type { ReactNode } from "react";

/**
 * Workspace used to prove query scope remains part of the list key.
 *
 * @remarks
 * Both successful and failed operations use the same isolated scope.
 *
 */
const WORKSPACE_ID = "workspace-a";
/**
 * Number of pending items in the API summary fixture.
 *
 * @remarks
 * The hook maps this count to its pending presentation value.
 *
 */
const PENDING_ENVELOPE_COUNT = 2;
/**
 * Default API query used to exercise the workspace collection hook.
 *
 * @remarks
 * The query is included in the cache key and forwarded to the port.
 *
 */
const query: ListEnvelopesQuery = {
  page: 1,
  pageSize: 25,
  sortBy: "updatedAt",
  sortOrder: "desc",
  status: ["all"],
};

/**
 * Valid collection fixture with distinct server summary values.
 *
 * @remarks
 * Its counts and item data verify mapping from server state to hook output.
 *
 */
const collection: EnvelopeCollection = {
  items: [
    {
      id: "NX-2025-084",
      title: "Services agreement",
      recipientEmail: "mariana.costa@example.test",
      status: "awaiting_signature",
      createdAt: "2025-01-08T10:00:00.000Z",
      updatedAt: "2025-01-08T10:48:00.000Z",
    },
  ],
  page: 1,
  pageSize: 25,
  totalItems: 1,
  totalPages: 1,
  summary: {
    total: 4,
    inProgress: PENDING_ENVELOPE_COUNT,
    completed: 1,
    draft: 1,
  },
};
/**
 * Number of list attempts expected across the failed query and manual retry.
 *
 * @remarks
 * One request fails and the user-triggered retry succeeds.
 *
 */
const EXPECTED_LIST_CALLS_AFTER_RETRY = 2;

/**
 * Creates a query provider with isolated retries and cache lifetime.
 *
 * @returns A fresh query client and hook-rendering wrapper.
 *
 * @remarks
 * Retries are disabled so each test controls its own request sequence.
 *
 */
function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  /**
   * Renders the list hook beneath the isolated query cache.
   *
   * @param root0 - The provider's child props.
   *
   * @param root0.children - Hook test tree rendered in the client context.
   *
   * @returns Provider containing the rendered hook tree.
   *
   * @remarks
   * The provider isolates cache and retry state for this query test.
   *
   */
  const queryProvider = ({
    children,
  }: {
    /**
     * Child tree rendered under the test query client.
     *
     * @remarks
     * The hook consumes its query client through this provider.
     *
     */
    readonly children: ReactNode;
  }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;

  return {
    client,
    wrapper: queryProvider,
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/**
 * Resolves the canonical fixture while checking the forwarded query signal.
 *
 * @param requestedQuery - Query forwarded by the hook.
 *
 * @param signal - Cancellation signal passed by TanStack Query.
 *
 * @returns The validated collection fixture.
 *
 * @remarks
 * The callback assertion verifies the query function receives its inputs.
 *
 */
function returnCollection(
  requestedQuery: ListEnvelopesQuery,
  signal: AbortSignal,
): Promise<EnvelopeCollection> {
  expect(requestedQuery).toEqual(query);
  expect(signal).toBeInstanceOf(AbortSignal);
  return Promise.resolve(collection);
}

it("returns collection records and server summary after success", async () => {
  const list = vi.fn(returnCollection);
  const { wrapper } = createWrapper();
  const { result } = renderHook(
    () => useEnvelopeListQuery({ workspaceId: WORKSPACE_ID, query, list }),
    { wrapper },
  );

  await waitFor(() => {
    expect(result.current.hasData).toBe(true);
  });

  expect(result.current.envelopes).toEqual(collection.items);
  expect(result.current.pendingCount).toBe(PENDING_ENVELOPE_COUNT);
  expect(result.current.completedCount).toBe(1);
  expect(result.current.draftCount).toBe(1);
  expect(result.current.pageCount).toBe(1);
  expect(result.current.totalItems).toBe(1);
  expect(list.mock.calls[0]).toEqual([query, expect.any(AbortSignal)]);
});

it("does not fetch an inactive collection until enabled", async () => {
  const list = vi.fn(returnCollection);
  const { wrapper } = createWrapper();
  const { result, rerender } = renderHook(
    ({ enabled }) =>
      useEnvelopeListQuery({ workspaceId: WORKSPACE_ID, query, list, enabled }),
    { initialProps: { enabled: false }, wrapper },
  );

  expect(list).not.toHaveBeenCalled();
  expect(result.current.hasData).toBe(false);
  rerender({ enabled: true });
  await waitFor(() => {
    expect(result.current.hasData).toBe(true);
  });
  expect(list).toHaveBeenCalledOnce();
});

it("maps normalized failures and retries the active query", async () => {
  const failure = new EnvelopeListQueryError({
    errorCode: frontendErrorCodes.networkError,
    fieldErrors: [],
  });
  const list = vi.fn().mockRejectedValue(failure);
  const { wrapper } = createWrapper();
  const { result } = renderHook(
    () => useEnvelopeListQuery({ workspaceId: WORKSPACE_ID, query, list }),
    { wrapper },
  );

  await waitFor(() => {
    expect(result.current.isQueryError).toBe(true);
  });
  expect(result.current.errorCode).toBe(frontendErrorCodes.networkError);
  expect(result.current.hasData).toBe(false);
  expect(result.current.envelopes).toEqual([]);

  let finishRetry: ((value: EnvelopeCollection) => void) | undefined;
  const pendingRetry = new Promise<EnvelopeCollection>((resolve) => {
    finishRetry = resolve;
  });
  list.mockReturnValue(pendingRetry);
  act(() => {
    result.current.retryEnvelopeQuery();
  });

  await waitFor(() => {
    expect(result.current.isFetching).toBe(true);
    expect(result.current.errorCode).toBe(frontendErrorCodes.networkError);
  });
  const resolveRetry = finishRetry;
  const isResolverMissing = resolveRetry === undefined;
  if (isResolverMissing) {
    throw new Error("The retry promise was not initialized.");
  }
  await act(async () => {
    resolveRetry(collection);
    await pendingRetry;
  });
  await waitFor(() => {
    expect(result.current.hasData).toBe(true);
    expect(result.current.errorCode).toBeUndefined();
  });
  expect(list.mock.calls).toHaveLength(EXPECTED_LIST_CALLS_AFTER_RETRY);
});

it("does not show a previous query's error while a different query loads", async () => {
  const failure = new EnvelopeListQueryError({
    errorCode: frontendErrorCodes.networkError,
    fieldErrors: [],
  });
  const pending = new Promise<EnvelopeCollection>(vi.fn());
  const list = vi.fn().mockRejectedValueOnce(failure).mockReturnValue(pending);
  const { wrapper } = createWrapper();
  const { result, rerender } = renderHook(
    ({ workspaceId }) => useEnvelopeListQuery({ workspaceId, query, list }),
    { initialProps: { workspaceId: WORKSPACE_ID }, wrapper },
  );

  await waitFor(() => {
    expect(result.current.errorCode).toBe(frontendErrorCodes.networkError);
  });
  act(() => {
    result.current.retryEnvelopeQuery();
  });
  await waitFor(() => {
    expect(result.current.isFetching).toBe(true);
  });
  rerender({ workspaceId: "workspace-b" });
  await waitFor(() => {
    expect(result.current.isPending).toBe(true);
    expect(result.current.errorCode).toBeUndefined();
  });
});
