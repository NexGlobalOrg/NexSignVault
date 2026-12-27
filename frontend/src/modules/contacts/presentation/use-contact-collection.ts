import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";

import { paginationConstraints } from "@nexsignvault/contracts";
import type {
  Contact,
  ListContactsQuery,
} from "@nexsignvault/validation/contacts";

import {
  contactQueryKeys,
  type ContactPort,
} from "@/modules/contacts/application/index.js";
import { revalidateQueryKeys } from "@/shared/query/revalidate-query-keys.js";

/**
 * Search context for a workspace contact request.
 *
 * @remarks
 * Search, status and workspace identity all participate in the query key.
 *
 */
interface ContactQuery {
  /**
   * Server-side search text.
   *
   * @remarks
   * The value is trimmed only when deciding whether to include it in the query.
   *
   */
  readonly search: string;
  /**
   * Server-side status filter including the all sentinel.
   *
   * @remarks
   * The sentinel requests every contact lifecycle status.
   *
   */
  readonly status: ListContactsQuery["status"];
  /**
   * Active workspace identity.
   *
   * @remarks
   * It scopes cached list keys and mutation revalidation.
   *
   */
  readonly workspaceId: string;
}

/**
 * Builds the normalized paginated contact query from page controls.
 *
 * @remarks
 * Fixed page constraints keep the cache key stable while search text stays
 * optional for unfiltered collections.
 *
 * @param search - Current server-side search text.
 *
 * @param status - Selected status filter or all sentinel.
 *
 * @returns Normalized list query preserved in the cache key.
 *
 */
function createContactListQuery(
  search: string,
  status: ListContactsQuery["status"],
): ListContactsQuery {
  const hasSearch = search.trim().length > 0;
  return {
    page: paginationConstraints.defaultPage,
    pageSize: paginationConstraints.maximumPageSize,
    sortBy: "updatedAt",
    sortOrder: paginationConstraints.defaultSortOrder,
    status,
    ...(hasSearch ? { search } : {}),
  };
}

/**
 * Coordinates a contact mutation with centralized server-state revalidation.
 *
 * @remarks
 * Mutation failure sets its own recoverable error and skips revalidation.
 * Refetch failure remains in the collection query error state and does not turn
 * a successful mutation into a failure.
 *
 * @param workspaceId - Workspace whose contact queries are revalidated.
 *
 * @returns Mutation runner and independent mutation-error state.
 *
 */
function useContactMutation(workspaceId: string) {
  const queryClient = useQueryClient();
  const [hasMutationError, setHasMutationError] = useState(false);
  const act = useCallback(
    async (
      operation: (signal: AbortSignal) => Promise<Contact>,
    ): Promise<boolean> => {
      setHasMutationError(false);
      try {
        await operation(new AbortController().signal);
      } catch {
        setHasMutationError(true);
        return false;
      }
      await revalidateQueryKeys(queryClient, [
        contactQueryKeys.workspace(workspaceId),
      ]);
      return true;
    },
    [queryClient, workspaceId],
  );
  return { act, hasMutationError };
}

/**
 * Loads and revalidates a workspace contact collection through its port.
 *
 * @remarks
 * React Query owns cache keys, cancellation and refetch state. Successful
 * mutations invalidate every contact query for the active workspace while
 * preserving active search and status controls.
 *
 * @param contacts - Workspace-scoped contact operations.
 *
 * @param query - Search, status and workspace identity.
 *
 * @param query.search - Current server-side search query.
 *
 * @param query.status - Current contact status filter.
 *
 * @param query.workspaceId - Workspace identity.
 *
 * @returns Collection query state and the mutation runner.
 *
 */
export function useContactCollection(
  contacts: ContactPort,
  query: ContactQuery,
) {
  const { search, status, workspaceId } = query;
  const listQuery = createContactListQuery(search, status);
  const collectionQuery = useQuery({
    queryKey: contactQueryKeys.list(workspaceId, listQuery),
    queryFn: ({ signal }) => contacts.list(listQuery, signal),
  });
  const mutation = useContactMutation(workspaceId);
  const hasQueryError = collectionQuery.isError;
  return {
    act: mutation.act,
    hasData: collectionQuery.data !== undefined,
    hasError: hasQueryError || mutation.hasMutationError,
    hasMutationError: mutation.hasMutationError,
    hasQueryError,
    isFetching: collectionQuery.isFetching,
    isPending: collectionQuery.isPending,
    items: collectionQuery.data?.items ?? [],
  };
}

/**
 * Collection state shared by contact presentation components.
 *
 * @remarks
 * Query loading, refetch, and mutation errors stay independent so each surface
 * can render its own feedback.
 *
 */
export type ContactCollectionState = ReturnType<typeof useContactCollection>;
