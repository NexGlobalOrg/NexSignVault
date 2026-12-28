import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { GlobalSearchQuery } from "@nexsignvault/validation/search";

import { GlobalSearchQueryError } from "@/modules/global-search/application/index.js";
import { useGlobalSearchQuery } from "@/modules/global-search/presentation/hooks/use-global-search-query.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";

import type { ReactNode } from "react";

/**
 * Search parameters used to verify forwarding and active-query retry behavior.
 *
 * @remarks
 * The stable query also distinguishes the expected cache key in each scenario.
 *
 */
const query: GlobalSearchQuery = { q: "documents", limit: 10 };
/**
 * Successful empty result used to isolate query lifecycle behavior.
 *
 * @remarks
 * No result rows are needed to verify request and error state transitions.
 *
 */
const emptyResponse = { items: [], total: 0, hasMore: false };
/**
 * Workspace whose cache scope is used across the isolated hook scenarios.
 *
 * @remarks
 * Query keys must include the same workspace passed to the search port.
 *
 */
const WORKSPACE_ID = "workspace-a";
/**
 * Search call count after one normalized failure and one manual retry.
 *
 * @remarks
 * The first request fails, then the retry resolves the same active query.
 *
 */
const EXPECTED_SEARCH_CALLS_AFTER_RETRY = 2;
/**
 * Normalized failure used to verify retry feedback across cache identities.
 *
 * @remarks
 * Its stable code is expected to remain visible only for the failed query.
 *
 */
const searchFailure = new GlobalSearchQueryError({
  errorCode: frontendErrorCodes.networkError,
  fieldErrors: [],
});

/**
 * Completes a deferred search response created by a retry test.
 *
 * @remarks
 * A missing resolver indicates that the test fixture was not initialized.
 *
 * @param resolve - Resolver captured when the deferred response was created.
 *
 * @returns Nothing after resolving the response.
 *
 * @throws {Error} If the deferred response has no resolver.
 *
 */
function resolveSearchRetry(
  resolve: ((value: typeof emptyResponse) => void) | undefined,
): void {
  const isResolverMissing = resolve === undefined;
  if (isResolverMissing) {
    throw new Error("The search retry promise was not initialized.");
  }
  resolve(emptyResponse);
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/**
 * Creates a fresh React Query cache for an isolated hook test.
 *
 * @remarks
 * Retries and garbage collection are disabled to keep requests deterministic.
 *
 * @returns A provider component wrapping the hook in its query context.
 *
 */
function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });

  /**
   * Provides the per-test client to the rendered hook.
   *
   * @param properties - Child element rendered inside the query provider.
   *
   * @param properties.children - Hook test tree that consumes the query client.
   *
   * @returns The child tree wrapped by its isolated query context.
   *
   */
  return function QueryProvider({
    children,
  }: {
    /**
     * Child element rendered inside the query provider.
     *
     * @remarks
     * Each test receives only its own hook tree.
     *
     */
    readonly children: ReactNode;
  }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}

it("does not call the search port for a disabled query", () => {
  const search = vi.fn();
  const { result } = renderHook(
    () =>
      useGlobalSearchQuery({
        enabled: false,
        query,
        search,
        workspaceId: WORKSPACE_ID,
      }),
    { wrapper: createWrapper() },
  );

  expect(result.current.isFetching).toBe(false);
  expect(result.current.isError).toBe(false);
  expect(search).not.toHaveBeenCalled();
});

it("forwards the active query and cancellation signal to the search port", async () => {
  const search = vi.fn().mockResolvedValue(emptyResponse);
  const { result } = renderHook(
    () =>
      useGlobalSearchQuery({
        enabled: true,
        query,
        search,
        workspaceId: WORKSPACE_ID,
      }),
    { wrapper: createWrapper() },
  );

  await waitFor(() => {
    expect(result.current.data).toEqual(emptyResponse);
  });

  expect(search).toHaveBeenCalledWith(query, expect.any(AbortSignal));
  expect(result.current.errorCode).toBeUndefined();
  expect(result.current.isError).toBe(false);
});

it("exposes normalized errors and retries the active query", async () => {
  let finishRetry: ((value: typeof emptyResponse) => void) | undefined;
  const pendingRetry = new Promise<typeof emptyResponse>((resolve) => {
    finishRetry = resolve;
  });
  const search = vi
    .fn()
    .mockRejectedValueOnce(searchFailure)
    .mockReturnValue(pendingRetry);
  const { result } = renderHook(
    () =>
      useGlobalSearchQuery({
        enabled: true,
        query,
        search,
        workspaceId: WORKSPACE_ID,
      }),
    { wrapper: createWrapper() },
  );

  await waitFor(() => {
    expect(result.current.isError).toBe(true);
  });
  expect(result.current.errorCode).toBe(frontendErrorCodes.networkError);

  act(() => {
    result.current.retry();
  });

  await waitFor(() => {
    expect(result.current.isRetrying).toBe(true);
    expect(result.current.isError).toBe(true);
    expect(result.current.errorCode).toBe(frontendErrorCodes.networkError);
  });
  await act(async () => {
    resolveSearchRetry(finishRetry);
    await pendingRetry;
  });
  await waitFor(() => {
    expect(result.current.data).toEqual(emptyResponse);
    expect(result.current.isRetrying).toBe(false);
  });
  expect(search).toHaveBeenCalledTimes(EXPECTED_SEARCH_CALLS_AFTER_RETRY);
});

it("does not carry retry feedback into a different search or workspace", async () => {
  let finishRetry: ((value: typeof emptyResponse) => void) | undefined;
  const pendingRetry = new Promise<typeof emptyResponse>((resolve) => {
    finishRetry = resolve;
  });
  const pendingNextSearch = new Promise<typeof emptyResponse>(vi.fn());
  const search = vi
    .fn()
    .mockRejectedValueOnce(searchFailure)
    .mockReturnValueOnce(pendingRetry)
    .mockReturnValueOnce(pendingNextSearch);
  const { result, rerender } = renderHook(
    ({ activeQuery, workspaceId }) =>
      useGlobalSearchQuery({
        enabled: true,
        query: activeQuery,
        search,
        workspaceId,
      }),
    {
      initialProps: { activeQuery: query, workspaceId: WORKSPACE_ID },
      wrapper: createWrapper(),
    },
  );
  await waitFor(() => {
    expect(result.current.isError).toBe(true);
  });
  act(() => {
    result.current.retry();
  });
  await waitFor(() => {
    expect(result.current.isRetrying).toBe(true);
  });
  rerender({
    activeQuery: { ...query, q: "other" },
    workspaceId: "workspace-b",
  });
  await waitFor(() => {
    expect(result.current.isFetching).toBe(true);
    expect(result.current.isRetrying).toBe(false);
    expect(result.current.isError).toBe(false);
    expect(result.current.errorCode).toBeUndefined();
  });
  await act(async () => {
    resolveSearchRetry(finishRetry);
    await pendingRetry;
  });
  expect(result.current.isError).toBe(false);
  expect(result.current.errorCode).toBeUndefined();
});

it("logs unexpected query failures and maps them to the unknown error", async () => {
  const unexpected = new Error("transport implementation leaked");
  const search = vi.fn().mockRejectedValue(unexpected);
  const consoleError = vi.spyOn(console, "error").mockImplementation(vi.fn());
  const { result } = renderHook(
    () =>
      useGlobalSearchQuery({
        enabled: true,
        query,
        search,
        workspaceId: WORKSPACE_ID,
      }),
    { wrapper: createWrapper() },
  );

  await waitFor(() => {
    expect(result.current.errorCode).toBe(frontendErrorCodes.unknownError);
  });

  expect(consoleError).toHaveBeenCalledWith(
    "Unexpected global search query failure.",
    unexpected,
  );
});
