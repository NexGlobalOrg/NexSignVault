import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { ListEnvelopesQuery } from "@nexsignvault/validation/envelopes";

import type { AppDependencies } from "@/app/contracts/app-dependencies.js";
import { useAppState } from "@/app/hooks/use-app-state.js";
import { createAppStateTestWrapper } from "@/app/hooks/use-app-state.test-support.js";
import { AppSections } from "@/app/navigation.js";
import {
  EnvelopeDisplayStatuses,
  EnvelopeFilters,
} from "@/modules/envelopes/presentation/index.js";
import { CURRENT_SESSION_FIXTURE } from "@/test-fixtures/current-session.js";

/**
 * Workspace scope for app-state request fixtures.
 *
 * @remarks
 * It keeps query cache and HTTP scope assertions deterministic.
 *
 */
const WORKSPACE_ID = "workspace-a";
/**
 * Requested later page used by pagination reset coverage.
 *
 * @remarks
 * Filter changes should return collection state to page one.
 *
 */
const LATER_PAGE = 3;
/**
 * Last page returned by server-page clamping fixtures.
 *
 * @remarks
 * Expired page requests recover to this server-selected page.
 *
 */
const LAST_AVAILABLE_PAGE = 2;
/**
 * Alternate page size used by remote list query coverage.
 *
 * @remarks
 * It verifies controlled page-size serialization.
 *
 */
const UPDATED_PAGE_SIZE = 50;
/**
 * Distinct result total used by search-race assertions.
 *
 * @remarks
 * It exposes accidental replacement of a newer search response.
 *
 */
const NEW_SEARCH_TOTAL = 2;
vi.mock("@/config/app-config.js", () => ({
  getAppConfig: () => ({ workspaceId: WORKSPACE_ID }),
}));

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    language: "pt-BR",
    t: (key: string) => key,
  }),
}));

/**
 * Empty server collection fixture for app-state query tests.
 *
 * @remarks
 * It includes canonical pagination and summary fields.
 *
 */
const collection = {
  items: [],
  page: 1,
  pageSize: 25,
  totalItems: 0,
  totalPages: 0,
  summary: { total: 0, inProgress: 0, completed: 0, draft: 0 },
};

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

/**
 * Renders app state with a test-specific remote collection response.
 *
 * @remarks
 * Each invocation creates a fresh query client and isolates its mocked ports.
 *
 * @param listEnvelopes - Controlled API mock for collection requests.
 *
 * @returns The rendered hook and its observable collection/search mocks.
 *
 */
function renderAppStateWithListMock(
  listEnvelopes: AppDependencies["listEnvelopes"],
) {
  const searchGlobal = vi.fn();
  const dependencies = {
    createEnvelope: vi.fn(),
    getCurrentSession: vi.fn().mockResolvedValue(CURRENT_SESSION_FIXTURE),
    updateSessionPreferences: vi
      .fn()
      .mockResolvedValue(CURRENT_SESSION_FIXTURE),
    listEnvelopes,
    searchGlobal,
  } as unknown as AppDependencies;
  const hook = renderHook(() => useAppState(dependencies), {
    wrapper: createAppStateTestWrapper(),
  });

  return { ...hook, listEnvelopes };
}

it("composes list state and resets filters and search on section changes", async () => {
  const listEnvelopes = vi.fn((query: ListEnvelopesQuery) =>
    Promise.resolve({
      ...collection,
      page: query.page,
    }),
  );
  const { result } = renderAppStateWithListMock(listEnvelopes);

  await waitFor(() => result.current.hasData);
  expect(result.current.workspaceId).toBe(WORKSPACE_ID);

  act(() => {
    result.current.onFilter(EnvelopeDisplayStatuses.Draft);
    result.current.onPageChange(LATER_PAGE);
    result.current.onSearch(" agreement ");
  });

  await waitFor(() => {
    expect(listEnvelopes).toHaveBeenCalledWith(
      expect.objectContaining({
        search: "agreement",
        status: ["draft"],
        page: 1,
      }),
      expect.any(AbortSignal),
    );
  });

  const callsBeforeReset = listEnvelopes.mock.calls.length;
  act(() => {
    result.current.changeSection(AppSections.Documents);
  });

  expect([
    result.current.section,
    result.current.activeFilter,
    result.current.search,
    result.current.page,
  ]).toEqual([AppSections.Documents, EnvelopeFilters.All, "", 1]);
  await waitFor(() => {
    expect(
      listEnvelopes.mock.calls.slice(callsBeforeReset).at(-1)?.[0],
    ).not.toHaveProperty("search");
  });
});

it("keeps a metric filter applied after navigation resets list controls", async () => {
  const listEnvelopes = vi.fn(() => Promise.resolve(collection));
  const { result } = renderAppStateWithListMock(listEnvelopes);
  await waitFor(() => {
    expect(result.current.hasData).toBe(true);
  });

  act(() => {
    result.current.changeSection(AppSections.Envelopes);
    result.current.onFilter(EnvelopeDisplayStatuses.Draft);
  });

  expect(result.current.section).toBe(AppSections.Envelopes);
  expect(result.current.activeFilter).toBe(EnvelopeDisplayStatuses.Draft);
  await waitFor(() => {
    expect(listEnvelopes).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, status: ["draft"] }),
      expect.any(AbortSignal),
    );
  });
});

it("keeps the latest search result when an older request settles late", async () => {
  const pending = new Map<string, (response: typeof collection) => void>();
  const listEnvelopes = vi.fn((query: ListEnvelopesQuery) => {
    const isUnfilteredQuery = query.search === undefined;
    if (isUnfilteredQuery) {
      return Promise.resolve(collection);
    }

    return new Promise<typeof collection>((resolve) => {
      pending.set(query.search ?? "", resolve);
    });
  });
  const { result } = renderAppStateWithListMock(listEnvelopes);
  await waitFor(() => {
    expect(result.current.hasData).toBe(true);
  });

  act(() => {
    result.current.onSearch("older");
  });
  await waitFor(() => {
    expect(pending.has("older")).toBe(true);
  });
  act(() => {
    result.current.onSearch("newer");
  });
  await waitFor(() => {
    expect(pending.has("newer")).toBe(true);
  });

  const resolveOlder = pending.get("older");
  const resolveNewer = pending.get("newer");
  const isMissingPendingRequest =
    resolveOlder === undefined || resolveNewer === undefined;
  if (isMissingPendingRequest) {
    throw new Error("Expected both search requests to be pending.");
  }
  await act(async () => {
    resolveNewer({ ...collection, totalItems: NEW_SEARCH_TOTAL });
    await Promise.resolve();
  });
  await waitFor(() => {
    expect(result.current.totalItems).toBe(NEW_SEARCH_TOTAL);
  });
  await act(async () => {
    resolveOlder({ ...collection, totalItems: 1 });
    await Promise.resolve();
  });
  expect(result.current.totalItems).toBe(NEW_SEARCH_TOTAL);
});

it("maps active and completed filters to canonical API statuses", async () => {
  const listEnvelopes = vi.fn(() => Promise.resolve(collection));
  const { result } = renderAppStateWithListMock(listEnvelopes);

  await waitFor(() => {
    expect(listEnvelopes).toHaveBeenCalled();
  });
  act(() => {
    result.current.onFilter(EnvelopeFilters.InProgress);
  });
  await waitFor(() => {
    expect(listEnvelopes).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: ["in_progress"] }),
      expect.any(AbortSignal),
    );
  });

  act(() => {
    result.current.onFilter(EnvelopeDisplayStatuses.Completed);
  });
  await waitFor(() => {
    expect(listEnvelopes).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: ["completed"] }),
      expect.any(AbortSignal),
    );
  });
});

it("maps exact advanced statuses to matching quick filters", async () => {
  const listEnvelopes = vi.fn(() => Promise.resolve(collection));
  const { result } = renderAppStateWithListMock(listEnvelopes);

  await waitFor(() => {
    expect(listEnvelopes).toHaveBeenCalled();
  });

  act(() => {
    result.current.onApplyStatusFilters([EnvelopeDisplayStatuses.Draft]);
  });
  expect(result.current.activeFilter).toBe(EnvelopeDisplayStatuses.Draft);

  act(() => {
    result.current.onApplyStatusFilters([
      EnvelopeDisplayStatuses.AwaitingSignature,
      EnvelopeDisplayStatuses.InReview,
      EnvelopeDisplayStatuses.ExpiringSoon,
    ]);
  });
  expect(result.current.activeFilter).toBe(EnvelopeFilters.InProgress);

  act(() => {
    result.current.onApplyStatusFilters([EnvelopeDisplayStatuses.Completed]);
  });
  expect(result.current.activeFilter).toBe(EnvelopeDisplayStatuses.Completed);

  act(() => {
    result.current.onApplyStatusFilters([]);
  });
  expect(result.current.activeFilter).toBe(EnvelopeFilters.All);
});

it("applies canonical multi-status filters and resets remote query controls", async () => {
  const listEnvelopes = vi.fn((query: ListEnvelopesQuery) =>
    Promise.resolve({ ...collection, page: query.page }),
  );
  const { result } = renderAppStateWithListMock(listEnvelopes);

  await waitFor(() => {
    expect(listEnvelopes).toHaveBeenCalled();
  });
  act(() => {
    result.current.onPageChange(LATER_PAGE);
    result.current.onApplyStatusFilters([
      EnvelopeDisplayStatuses.Draft,
      EnvelopeDisplayStatuses.Completed,
    ]);
  });

  await waitFor(() => {
    expect(listEnvelopes).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        pageSize: 25,
        status: [
          EnvelopeDisplayStatuses.Completed,
          EnvelopeDisplayStatuses.Draft,
        ],
      }),
      expect.any(AbortSignal),
    );
  });
});

it("uses the selected page size and sort order for remote requests", async () => {
  const listEnvelopes = vi.fn((query: ListEnvelopesQuery) =>
    Promise.resolve({ ...collection, page: query.page }),
  );
  const { result } = renderAppStateWithListMock(listEnvelopes);

  await waitFor(() => {
    expect(listEnvelopes).toHaveBeenCalled();
  });
  act(() => {
    result.current.onPageSizeChange(UPDATED_PAGE_SIZE);
    result.current.onSortChange("title", "asc");
  });

  await waitFor(() => {
    expect(listEnvelopes).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        pageSize: UPDATED_PAGE_SIZE,
        sortBy: "title",
        sortOrder: "asc",
      }),
      expect.any(AbortSignal),
    );
  });
});

it("recovers the controlled page when the API clamps an expired page", async () => {
  const listEnvelopes = vi.fn((query: ListEnvelopesQuery) => {
    const isRequestedPageBeyondLastPage = query.page > LAST_AVAILABLE_PAGE;
    return Promise.resolve({
      ...collection,
      page: isRequestedPageBeyondLastPage ? LAST_AVAILABLE_PAGE : query.page,
    });
  });
  const { result } = renderAppStateWithListMock(listEnvelopes);

  await waitFor(() => {
    expect(result.current.hasData).toBe(true);
  });
  act(() => {
    result.current.onPageChange(LATER_PAGE);
  });

  await waitFor(() => {
    expect(result.current.page).toBe(LAST_AVAILABLE_PAGE);
  });
  expect(listEnvelopes).toHaveBeenLastCalledWith(
    expect.objectContaining({ page: LAST_AVAILABLE_PAGE }),
    expect.any(AbortSignal),
  );
});
