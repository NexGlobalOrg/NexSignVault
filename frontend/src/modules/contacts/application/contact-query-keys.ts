import type { ListContactsQuery } from "@nexsignvault/validation/contacts";

/**
 * Workspace-scoped cache keys for contact collections.
 *
 * @remarks
 * The normalized paginated query remains in the leaf key so active search,
 * status, sort and pagination are preserved across invalidation.
 *
 */
export const contactQueryKeys = {
  all: ["contacts"] as const,
  workspace: (workspaceId: string) =>
    [...contactQueryKeys.all, workspaceId] as const,
  list: (workspaceId: string, query: ListContactsQuery) =>
    [...contactQueryKeys.workspace(workspaceId), query] as const,
};
