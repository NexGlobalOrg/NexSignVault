import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { EnvelopeCollection } from "@nexsignvault/validation/envelopes";

import { useDashboardAttention } from "@/modules/dashboard/presentation/use-dashboard-attention.js";
import { EnvelopeListQueryError } from "@/modules/envelopes/application/index.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";

import type { ReactNode } from "react";

/**
 * Workspace-wide total deliberately exceeding the returned attention page.
 *
 * @remarks
 * The dashboard count must not be derived from the number of loaded rows.
 *
 */
const MATCHING_TOTAL = 17;
/**
 * Size of the first page returned by the existing collection endpoint.
 *
 * @remarks
 * The selected page-size option is valid for the canonical list contract.
 *
 */
const PAGE_SIZE = 10;
/**
 * Workspace used as the initial cache scope in the isolated hook tests.
 *
 * @remarks
 * Another workspace is selected to verify independent query keys.
 *
 */
const WORKSPACE_ID = "workspace-a";
/**
 * Number of requests made after changing the active workspace.
 *
 * @remarks
 * Each workspace requires its own cache entry.
 *
 */
const WORKSPACE_REQUEST_COUNT = 2;
/**
 * Valid filtered collection with additional matches on a second page.
 *
 * @remarks
 * Every row has an attention status, as required by the requested filter.
 *
 */
const collection: EnvelopeCollection = {
  items: Array.from(Array.from({ length: PAGE_SIZE }).keys(), (index) => ({
    id: `NX-${index}`,
    title: `Agreement ${index}`,
    recipientEmail: "recipient@example.test",
    status: "awaiting_signature" as const,
    createdAt: "2025-01-08T10:00:00.000Z",
    updatedAt: "2025-01-08T10:48:00.000Z",
  })),
  page: 1,
  pageSize: PAGE_SIZE,
  totalItems: MATCHING_TOTAL,
  totalPages: 2,
  summary: {
    total: MATCHING_TOTAL,
    inProgress: MATCHING_TOTAL,
    completed: 0,
    draft: 0,
  },
};

/**
 * Creates an isolated cache for an attention hook test.
 *
 * @remarks
 * Automatic retries are disabled so each test controls failure recovery.
 *
 * @returns A provider wrapper with a fresh query client.
 *
 */
function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  /**
   * Renders children under the isolated query client.
   *
   * @param root0 - Provider properties.
   *
   * @param root0.children - Hook test content.
   *
   * @returns The test query provider.
   *
   */
  return function QueryProvider({
    children,
  }: {
    /**
     * Content consuming the isolated query cache.
     *
     * @remarks
     * The testing library mounts the hook beneath this provider.
     *
     */
    readonly children: ReactNode;
  }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}

afterEach(cleanup);

it("requests attention statuses and uses the workspace-wide filtered total", async () => {
  const list = vi.fn().mockResolvedValue(collection);
  const { result, rerender } = renderHook(
    ({ active, workspaceId }) =>
      useDashboardAttention({
        active,
        workspaceId,
        list,
        language: "en",
        timeZone: "UTC",
      }),
    {
      initialProps: { active: false, workspaceId: WORKSPACE_ID },
      wrapper: createWrapper(),
    },
  );
  expect(list).not.toHaveBeenCalled();
  rerender({ active: true, workspaceId: WORKSPACE_ID });
  await waitFor(() => {
    expect(result.current.data.hasEnvelopeData).toBe(true);
  });
  expect(list).toHaveBeenCalledWith(
    {
      page: 1,
      pageSize: PAGE_SIZE,
      sortBy: "updatedAt",
      sortOrder: "desc",
      status: ["awaiting_signature", "expiring_soon"],
    },
    expect.any(AbortSignal),
  );
  expect(result.current.data.totalItems).toBe(MATCHING_TOTAL);
  expect(result.current.data.urgent).toHaveLength(PAGE_SIZE);
  rerender({ active: true, workspaceId: "workspace-b" });
  await waitFor(() => {
    expect(list).toHaveBeenCalledTimes(WORKSPACE_REQUEST_COUNT);
  });
});

it("surfaces and retries an attention failure independently", async () => {
  const failure = new EnvelopeListQueryError({
    errorCode: frontendErrorCodes.networkError,
    fieldErrors: [],
  });
  const list = vi
    .fn()
    .mockRejectedValueOnce(failure)
    .mockResolvedValue(collection);
  const { result } = renderHook(
    () =>
      useDashboardAttention({
        active: true,
        workspaceId: WORKSPACE_ID,
        list,
        language: "en",
        timeZone: "UTC",
      }),
    { wrapper: createWrapper() },
  );
  await waitFor(() => {
    expect(result.current.showStatus).toBe(true);
  });
  expect(result.current.data.hasEnvelopeData).toBe(false);
  expect(result.current.status.errorCode).toBe(frontendErrorCodes.networkError);
  act(() => {
    result.current.status.onRetry();
  });
  await waitFor(() => {
    expect(result.current.data.totalItems).toBe(MATCHING_TOTAL);
    expect(result.current.showStatus).toBe(false);
  });
});
