import { useEffect, useState } from "react";

import { envelopeListConstraints } from "@nexsignvault/contracts";
import type { ListEnvelopesQuery } from "@nexsignvault/validation/envelopes";

import type { AppDependencies } from "@/app/contracts/app-dependencies.js";
import { useEnvelopeCreate } from "@/app/hooks/use-envelope-create.js";
import { useEnvelopeListQuery } from "@/app/hooks/use-envelope-list-query.js";
import type { NexSignVaultTranslate } from "@/i18n/use-nexsignvault-translation.js";
import {
  EnvelopeDisplayStatuses,
  EnvelopeFilters,
  type EnvelopeDisplayStatus,
  type EnvelopeFilter,
} from "@/modules/envelopes/presentation/index.js";

/**
 * Delay before transient search text becomes a collection query.
 *
 * @remarks
 * The delay avoids sending a server request for every keystroke.
 *
 */
const ENVELOPE_SEARCH_DEBOUNCE_MS = 250;

/**
 * Identifies the cache scope used when no workspace is configured.
 *
 * @remarks
 * The request still reaches the API without a workspace header so the server
 * can return an explicit authorization failure.
 *
 */

/**
 * Lifecycle values represented by the in-progress quick filter.
 *
 * @remarks
 * The same set is used to synchronize quick-filter tabs with exact selections.
 *
 */
const inProgressDisplayStatuses: readonly EnvelopeDisplayStatus[] = [
  EnvelopeDisplayStatuses.AwaitingSignature,
  EnvelopeDisplayStatuses.InReview,
  EnvelopeDisplayStatuses.ExpiringSoon,
];
/**
 * Stable URL and query-cache order for individually selected statuses.
 */
/**
 * Stable order for selected status values in requests and cache keys.
 *
 * @remarks
 * Checkbox interaction order does not affect the resulting query identity.
 *
 */
const canonicalDisplayStatusOrder: readonly EnvelopeDisplayStatus[] = [
  EnvelopeDisplayStatuses.AwaitingSignature,
  EnvelopeDisplayStatuses.InReview,
  EnvelopeDisplayStatuses.ExpiringSoon,
  EnvelopeDisplayStatuses.Completed,
  EnvelopeDisplayStatuses.Draft,
];

/**
 * Describes actions required by envelope state after a successful creation.
 *
 * @remarks
 * These callbacks keep navigation and notifications in the app layer.
 *
 */
interface EnvelopeStateCallbacks {
  /**
   * Navigates to the envelope list.
   *
   * @remarks
   * Successful creation returns the user to the collection.
   *
   */
  readonly setSection: () => void;

  /**
   * Presents a localized success notification.
   *
   * @remarks
   * The application owns the toast presentation.
   *
   */
  readonly showToast: (message: string) => void;

  /**
   * Translates a stable message key.
   *
   * @remarks
   * User-visible copy is resolved through the active locale.
   *
   */
  readonly t: NexSignVaultTranslate;
}

/**
 * Describes the inputs used to construct the collection request.
 *
 * @remarks
 * Search text is normalized before it becomes part of the server query key.
 *
 */
interface EnvelopeListQueryInput {
  /**
   * Current status filter selected in the interface.
   *
   * @remarks
   * This value is mapped to the canonical API status parameter.
   *
   */
  readonly activeFilter: EnvelopeFilter | null;
  /**
   * Specific lifecycle statuses selected in the advanced filter panel.
   *
   * @remarks
   * This selection is used only when no quick filter represents the state.
   *
   */
  readonly selectedStatuses: readonly EnvelopeDisplayStatus[];

  /**
   * Search text entered by the user.
   *
   * @remarks
   * Whitespace-only input is omitted from the request.
   *
   */
  readonly search: string;

  /**
   * One-based server pagination page.
   *
   * @remarks
   * Changing this value updates the query-cache key.
   *
   */
  readonly page: number;
  /**
   * Current number of matching envelopes requested per page.
   *
   * @remarks
   * The value is included in the server query key.
   *
   */
  readonly pageSize: number;
  /**
   * Field used to order the matching collection.
   *
   * @remarks
   * Only fields supported by the list API are represented by this type.
   *
   */
  readonly sortBy: ListEnvelopesQuery["sortBy"];
  /**
   * Direction used to order the matching collection.
   *
   * @remarks
   * Direction changes select a distinct remote collection query.
   *
   */
  readonly sortOrder: ListEnvelopesQuery["sortOrder"];
}

/**
 * Describes inputs needed to reconcile the displayed page with server state.
 *
 * @remarks
 * A server response may correct an out-of-range requested page after filters
 * or totals change; the corrected page then becomes the next query key.
 *
 */
type SynchronizedEnvelopeQueryInput = Parameters<
  typeof useEnvelopeListQuery
>[0] &
  Pick<ReturnType<typeof useEnvelopePaginationState>, "page" | "setPage">;

/**
 * Fetches one envelope collection and synchronizes valid server page changes.
 *
 * @remarks
 * The server remains authoritative if a requested page is no longer available.
 *
 * @param input - Workspace query, request parameters, and page state.
 *
 * @param input.list - Port that fetches the validated collection.
 *
 * @param input.page - Page currently requested by the client.
 *
 * @param input.query - Normalized filters and pagination for the request.
 *
 * @param input.setPage - Updates page state after a valid server correction.
 *
 * @param input.workspaceId - Workspace scope for the query cache and request.
 *
 * @returns Collection data and request status from the list query.
 *
 */
function useSynchronizedEnvelopeListState({
  list,
  page,
  query,
  setPage,
  workspaceId,
}: SynchronizedEnvelopeQueryInput) {
  const listState = useEnvelopeListQuery({ list, query, workspaceId });
  const shouldSyncServerPage = listState.hasData && listState.page !== page;

  useEffect(() => {
    if (shouldSyncServerPage) {
      setPage(listState.page);
    }
  }, [listState.hasData, listState.page, setPage, shouldSyncServerPage]);

  return listState;
}

/**
 * Resolves the detailed statuses represented by a quick filter.
 *
 * @remarks
 * Aggregate filters expand to their business lifecycle values; the all-filter
 * is represented by an empty selection so the query builder can use its API
 * aggregate value.
 *
 * @param filter - Selected aggregate or exact-status quick filter.
 *
 * @returns Lifecycle values represented by that quick filter.
 *
 */
function getStatusesForFilter(
  filter: EnvelopeFilter,
): readonly EnvelopeDisplayStatus[] {
  switch (filter) {
    case EnvelopeFilters.All:
      return [];
    case EnvelopeFilters.InProgress:
      return inProgressDisplayStatuses;
    case EnvelopeDisplayStatuses.Completed:
      return [EnvelopeDisplayStatuses.Completed];
    case EnvelopeDisplayStatuses.Draft:
      return [EnvelopeDisplayStatuses.Draft];
  }
}

/**
 * Maps an exact status selection to a matching quick-filter tab when possible.
 *
 * @remarks
 * Custom combinations remain represented as exact status selections rather
 * than being coerced into a broader quick filter.
 *
 * @param statuses - Applied lifecycle statuses.
 *
 * @returns A matching quick filter, or null for a custom combination.
 *
 */
function getQuickFilterForStatuses(
  statuses: readonly EnvelopeDisplayStatus[],
): EnvelopeFilter | null {
  const hasNoSelectedStatuses = statuses.length === 0;

  if (hasNoSelectedStatuses) {
    return EnvelopeFilters.All;
  }

  const isInProgressSelection = isExactStatusSelection(
    statuses,
    inProgressDisplayStatuses,
  );
  const isCompletedSelection = isExactStatusSelection(statuses, [
    EnvelopeDisplayStatuses.Completed,
  ]);
  const isDraftSelection = isExactStatusSelection(statuses, [
    EnvelopeDisplayStatuses.Draft,
  ]);

  if (isInProgressSelection) {
    return EnvelopeFilters.InProgress;
  }

  if (isCompletedSelection) {
    return EnvelopeDisplayStatuses.Completed;
  }

  if (isDraftSelection) {
    return EnvelopeDisplayStatuses.Draft;
  }

  return null;
}

/**
 * Checks whether two status selections contain exactly the same values.
 *
 * @remarks
 * Order does not affect a quick-filter match, but duplicate or extra values do.
 *
 * @param statuses - Lifecycle values selected by the user.
 *
 * @param expected - Lifecycle values represented by one quick filter.
 *
 * @returns Whether the selections have equal length and members.
 *
 */
function isExactStatusSelection(
  statuses: readonly EnvelopeDisplayStatus[],
  expected: readonly EnvelopeDisplayStatus[],
): boolean {
  const hasExpectedCount = statuses.length === expected.length;
  const hasEveryExpectedStatus = expected.every((status) =>
    statuses.includes(status),
  );

  return hasExpectedCount && hasEveryExpectedStatus;
}

/**
 * Converts a display filter into its stable API status parameter.
 *
 * @remarks
 * Aggregate presentation filters map to the API's canonical query values.
 *
 * @param filter - Selected aggregate or status filter.
 *
 * @returns The API's accepted status-filter value.
 *
 */
function toApiStatusFilter(
  filter: EnvelopeFilter,
): ListEnvelopesQuery["status"] {
  switch (filter) {
    case EnvelopeFilters.All:
      return ["all"];
    case EnvelopeFilters.InProgress:
      return ["in_progress"];
    case EnvelopeDisplayStatuses.Completed:
      return ["completed"];
    case EnvelopeDisplayStatuses.Draft:
      return ["draft"];
  }
}

/**
 * Orders status selections identically regardless of checkbox interaction order.
 *
 * @remarks
 * The output order is the canonical API/cache-key order, with unknown values
 * excluded by the typed status input.
 *
 * @param statuses - Selected envelope lifecycle values.
 *
 * @returns Selected values in canonical API and cache-key order.
 *
 */
function normalizeSelectedStatuses(
  statuses: readonly EnvelopeDisplayStatus[],
): EnvelopeDisplayStatus[] {
  return canonicalDisplayStatusOrder.filter((status) =>
    statuses.includes(status),
  );
}

/**
 * Converts transient controls into a validated API query.
 *
 * @remarks
 * Blank search text is omitted, while pagination and sorting remain explicit.
 *
 * @param input - Current filter, search, and page values.
 *
 * @param input.activeFilter - Selected display status.
 *
 * @param input.search - Search text to normalize.
 *
 * @param input.page - One-based page requested from the server.
 *
 * @param input.pageSize - Number of records requested per page.
 *
 * @param input.selectedStatuses - Exact status selection from the advanced filter.
 *
 * @param input.sortBy - Contract field used to order matching records.
 *
 * @param input.sortOrder - Direction used to order matching records.
 *
 * @returns Canonical parameters for the envelope collection endpoint.
 *
 */
function buildEnvelopeListQuery({
  activeFilter,
  search,
  page,
  pageSize,
  selectedStatuses,
  sortBy,
  sortOrder,
}: EnvelopeListQueryInput): ListEnvelopesQuery {
  const trimmedSearch = search.trim();
  const hasSearchTerm = trimmedSearch.length > 0;
  const hasExactStatusSelection = activeFilter === null;

  return {
    ...(hasSearchTerm ? { search: trimmedSearch } : {}),
    page,
    pageSize,
    sortBy,
    sortOrder,
    status: hasExactStatusSelection
      ? normalizeSelectedStatuses(selectedStatuses)
      : toApiStatusFilter(activeFilter),
  };
}

/**
 * Owns immediate and debounced search state for the envelope collection.
 *
 * @remarks
 * Only settled text is used as the server query; the input remains responsive.
 *
 * @param setPage - Updates the collection page after search changes.
 *
 * @returns Search values, pending state, and update callbacks.
 *
 */
function useEnvelopeSearchControls(setPage: (page: number) => void) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const hasPendingSearch = search.trim() !== debouncedSearch.trim();

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      setDebouncedSearch(search);
    }, ENVELOPE_SEARCH_DEBOUNCE_MS);

    return () => {
      clearTimeout(debounceTimer);
    };
  }, [search]);

  /**
   * Updates search text and returns list pagination to its first page.
   *
   * @remarks
   * Search is submitted to the canonical API rather than filtered locally.
   *
   * @param value - Current search input value.
   *
   * @returns The query key updates with the new search.
   *
   */
  function onSearch(value: string): void {
    setSearch(value);
    setPage(1);
  }

  return {
    debouncedSearch,
    hasPendingSearch,
    onSearch,
    search,
    setSearch,
  };
}

/**
 * Owns page, size, and sorting controls for the remote envelope collection.
 *
 * @remarks
 * These values form part of the list query key; requested page-size and sort
 * changes restart pagination at the first page.
 *
 * @returns Current collection controls, setters, and user-facing callbacks.
 *
 */
function useEnvelopePaginationState() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(
    envelopeListConstraints.defaultPageSize,
  );
  const [sortBy, setSortBy] =
    useState<ListEnvelopesQuery["sortBy"]>("updatedAt");
  const [sortOrder, setSortOrder] =
    useState<ListEnvelopesQuery["sortOrder"]>("desc");

  /**
   * Changes the server sort while rejecting unsupported field names.
   *
   * @remarks
   * Unsupported fields are rejected before state changes so the query cannot
   * enter a sort state outside the API contract.
   *
   * @param nextSortBy - Canonical collection field to order by.
   *
   * @param nextSortOrder - Requested sort direction.
   *
   * @returns The collection query restarts from its first page.
   *
   * @throws {RangeError} If the field is not part of the list contract.
   *
   */
  function onSortChange(
    nextSortBy: string,
    nextSortOrder: ListEnvelopesQuery["sortOrder"],
  ): void {
    const isUnsupportedSortField =
      nextSortBy !== "title" && nextSortBy !== "updatedAt";

    if (isUnsupportedSortField) {
      throw new RangeError("Envelope collection sort field is unsupported.");
    }

    setSortBy(nextSortBy);
    setSortOrder(nextSortOrder);
    setPage(1);
  }

  return {
    onPageChange: setPage,
    onPageSizeChange: (nextPageSize: number) => {
      setPageSize(nextPageSize);
      setPage(1);
    },
    onSortChange,
    page,
    pageSize,
    pageSizeOptions: envelopeListConstraints.pageSizeOptions,
    setPage,
    sortBy,
    sortOrder,
  };
}

/**
 * Owns quick-filter and exact-status selections for the collection.
 *
 * @remarks
 * Selecting either control clears the other representation and resets the
 * requested server page to avoid keeping an out-of-range result page.
 *
 * @param setPage - Resets pagination when the applied status selection changes.
 *
 * @returns Current selected statuses and callbacks that update the filter state.
 *
 */
function useEnvelopeFilterState(setPage: (page: number) => void) {
  const [activeFilter, setActiveFilter] = useState<EnvelopeFilter | null>(
    EnvelopeFilters.All,
  );
  const [selectedStatuses, setSelectedStatuses] = useState<
    readonly EnvelopeDisplayStatus[]
  >([]);
  const appliedStatuses =
    activeFilter === null
      ? selectedStatuses
      : getStatusesForFilter(activeFilter);

  /**
   * Updates the selected status filter and resets pagination.
   *
   * @remarks
   * The selected value is translated to an API filter before querying.
   *
   * @param value - Newly selected status filter.
   *
   * @returns The query key updates with the new filter.
   *
   */
  function onFilter(value: EnvelopeFilter): void {
    setActiveFilter(value);
    setSelectedStatuses([]);
    setPage(1);
  }

  /**
   * Applies exact lifecycle statuses and synchronizes a matching quick tab.
   *
   * @remarks
   * Unmatched combinations remain exact selections for the API query.
   *
   * @param statuses - Selected envelope lifecycle values.
   *
   * @returns The selected filter state and page are updated.
   *
   */
  function onApplyStatusFilters(
    statuses: readonly EnvelopeDisplayStatus[],
  ): void {
    const matchingQuickFilter = getQuickFilterForStatuses(statuses);
    const hasMatchingQuickFilter = matchingQuickFilter !== null;

    setActiveFilter(matchingQuickFilter);
    setSelectedStatuses(hasMatchingQuickFilter ? [] : [...statuses]);
    setPage(1);
  }

  return {
    activeFilter,
    appliedStatuses,
    onApplyStatusFilters,
    onFilter,
    selectedStatuses,
  };
}

/**
 * Owns workspace-scoped envelope state and list query controls.
 *
 * @remarks
 * Query data, pagination, and counts come from the API; React state holds only
 * transient search and filter controls.
 *
 * @param dependencies - Application ports bound at the composition root.
 *
 * @param callbacks - Locale and navigation actions used after creation.
 *
 * @param options - Active workspace scope and query key ownership.
 *
 * @param options.workspaceId - Workspace identifier shared by all envelope requests.
 *
 * @returns Query data, request state, create mutation, and list interaction actions.
 *
 */
interface EnvelopeStateOptions {
  /**
   * Active workspace identifier shared by envelope queries.
   *
   * @remarks
   * It is passed to cache keys and HTTP workspace headers.
   *
   */
  readonly workspaceId: string;
}

/**
 * Composes workspace envelope state over application ports.
 *
 * @remarks
 * It owns transient list controls and returns the active workspace scope.
 *
 * @param dependencies - Application capabilities bound by composition.
 *
 * @param callbacks - Locale and navigation actions after envelope creation.
 *
 * @param options - Active workspace scope.
 *
 * @returns Envelope query, mutation and interaction state.
 *
 */
export function useEnvelopeState(
  dependencies: AppDependencies,
  callbacks: EnvelopeStateCallbacks,
  options: EnvelopeStateOptions,
) {
  /**
   * Active workspace scope used by envelope list and mutation cache keys.
   *
   * @remarks
   * The value comes from runtime application workspace state.
   *
   */
  const workspaceId = options.workspaceId;
  const { setPage, ...paginationState } = useEnvelopePaginationState();
  const { selectedStatuses, ...filterState } = useEnvelopeFilterState(setPage);
  const searchState = useEnvelopeSearchControls(setPage);
  const listState = useSynchronizedEnvelopeListState({
    workspaceId,
    page: paginationState.page,
    setPage,
    query: buildEnvelopeListQuery({
      activeFilter: filterState.activeFilter,
      search: searchState.debouncedSearch,
      page: paginationState.page,
      pageSize: paginationState.pageSize,
      selectedStatuses,
      sortBy: paginationState.sortBy,
      sortOrder: paginationState.sortOrder,
    }),
    list: dependencies.listEnvelopes,
  });
  const isSearchPending =
    searchState.hasPendingSearch ||
    (searchState.search.trim().length > 0 && listState.isFetching);
  const createEnvelope = useEnvelopeCreate(dependencies, workspaceId, {
    onFilter: filterState.onFilter,
    onSearch: searchState.setSearch,
    setSection: callbacks.setSection,
    showToast: callbacks.showToast,
    t: callbacks.t,
  });

  return {
    ...listState,
    ...filterState,
    ...paginationState,
    createEnvelope,
    hasPendingSearch: searchState.hasPendingSearch,
    isSearchPending,
    onSearch: searchState.onSearch,
    search: searchState.search,
    workspaceId,
  };
}
