import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";

import type { Template } from "@nexsignvault/validation/templates";

import {
  templateQueryKeys,
  type TemplateListQuery,
  type TemplatePort,
} from "@/modules/templates/application/index.js";
import { revalidateQueryKeys } from "@/shared/query/revalidate-query-keys.js";

/**
 * Inputs required to load and mutate the active template collection.
 *
 * @remarks
 * Search, status, and workspace changes each produce a new query key.
 *
 */
interface UseTemplateCollectionProps {
  /**
   * Application port for template operations.
   *
   * @remarks
   * The presentation layer invokes template requests only through this port.
   *
   */
  readonly templates: TemplatePort;
  /**
   * Current user-entered search expression.
   *
   * @remarks
   * Search text becomes part of the collection query key.
   *
   */
  readonly search: string;
  /**
   * Current lifecycle filter value including the all sentinel.
   *
   * @remarks
   * The selected filter becomes part of the collection query key.
   *
   */
  readonly status: string;
  /**
   * Identifier of the active workspace.
   *
   * @remarks
   * Workspace changes select a separate cached collection scope.
   *
   */
  readonly workspaceId: string;
}

/**
 * Coordinates a template mutation with centralized server-state revalidation.
 *
 * @remarks
 * Mutation failure is tracked separately from query/refetch failure. A failed
 * refetch remains visible on the collection query and does not turn successful
 * mutation completion into failure.
 *
 * @param workspaceId - Workspace whose template queries are revalidated.
 *
 * @returns Mutation runner and independent mutation-error state.
 *
 */
function useTemplateMutation(workspaceId: string) {
  const queryClient = useQueryClient();
  const [hasMutationError, setHasMutationError] = useState(false);
  const mutate = useCallback(
    async (
      operation: (signal: AbortSignal) => Promise<Template>,
    ): Promise<boolean> => {
      setHasMutationError(false);
      try {
        await operation(new AbortController().signal);
      } catch {
        setHasMutationError(true);
        return false;
      }
      await revalidateQueryKeys(queryClient, [
        templateQueryKeys.workspace(workspaceId),
      ]);
      return true;
    },
    [queryClient, workspaceId],
  );
  return { hasMutationError, mutate };
}

/**
 * Owns abortable template queries and centralized mutation revalidation.
 *
 * @remarks
 * React Query stores each workspace/search/status collection separately and
 * preserves cached rows while affected template queries refetch.
 *
 * @param props - Port and active collection query inputs.
 *
 * @returns Current template records and asynchronous operation state.
 *
 */
export function useTemplateCollection(props: UseTemplateCollectionProps) {
  const { templates, search, status, workspaceId } = props;
  const listQuery: TemplateListQuery = { search, status };
  const collectionQuery = useQuery({
    queryKey: templateQueryKeys.list(workspaceId, listQuery),
    queryFn: ({ signal }) => templates.list(search, status, signal),
  });
  const mutation = useTemplateMutation(workspaceId);
  const hasQueryError = collectionQuery.isError;
  return {
    hasData: collectionQuery.data !== undefined,
    hasError: hasQueryError || mutation.hasMutationError,
    hasMutationError: mutation.hasMutationError,
    hasQueryError,
    isFetching: collectionQuery.isFetching,
    isPending: collectionQuery.isPending,
    items: collectionQuery.data?.items ?? [],
    mutate: mutation.mutate,
  };
}
