import type { GlobalSearchQuery } from "@nexsignvault/validation/search";

/**
 * Defines stable cache keys for workspace-scoped global-search results.
 *
 * @remarks
 * Workspace identity is part of every search key to prevent cross-workspace
 * cache reuse.
 *
 */
export const globalSearchQueryKeys = {
  /** Root used to invalidate all global-search cache entries. */
  all: ["global-search"] as const,
  /**
   * Cache prefix for one workspace.
   *
   * @remarks
   * Invalidating this prefix affects only the selected workspace.
   *
   * @param workspaceId - Stable workspace identifier.
   *
   * @returns The key shared by every global-search query for this workspace.
   *
   */
  workspace: (workspaceId: string) =>
    [...globalSearchQueryKeys.all, workspaceId] as const,
  /**
   * Cache key for one query and result limit in a workspace.
   *
   * @remarks
   * Query parameters distinguish debounce results from one another.
   *
   * @param workspaceId - Stable workspace identifier.
   *
   * @param query - Normalized query and result limit.
   *
   * @returns The complete cache key for this workspace search.
   *
   */
  search: (workspaceId: string, query: GlobalSearchQuery) =>
    [...globalSearchQueryKeys.workspace(workspaceId), query] as const,
};
