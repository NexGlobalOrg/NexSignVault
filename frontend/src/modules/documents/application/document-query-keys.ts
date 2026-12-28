import type { ListDocumentsQuery } from "@nexsignvault/validation/documents";

/**
 * Workspace-scoped cache keys for document collections.
 *
 * @remarks
 * Workspace identity precedes the list query so invalidation refreshes only the
 * affected workspace and preserves every active filter, sort and page parameter.
 *
 */
export const documentQueryKeys = {
  all: ["documents"] as const,
  workspace: (workspaceId: string) =>
    [...documentQueryKeys.all, workspaceId] as const,
  list: (workspaceId: string, query: ListDocumentsQuery) =>
    [...documentQueryKeys.workspace(workspaceId), query] as const,
};
