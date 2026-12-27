/**
 * Normalized template collection query stored in cache keys.
 *
 * @remarks
 * Search and status values identify distinct cached template collections.
 *
 */
export interface TemplateListQuery {
  /**
   * Server-side search text.
   *
   * @remarks
   * Normalized search text separates collection cache entries.
   *
   */
  readonly search: string;
  /**
   * Server-side lifecycle status filter or all sentinel.
   *
   * @remarks
   * The selected status separates collection cache entries.
   *
   */
  readonly status: string;
}

/**
 * Workspace-scoped cache keys for template collections.
 *
 * @remarks
 * Search and status remain in the leaf key so revalidation refreshes the
 * current collection without changing its active filters.
 *
 */
export const templateQueryKeys = {
  all: ["templates"] as const,
  workspace: (workspaceId: string) =>
    [...templateQueryKeys.all, workspaceId] as const,
  list: (workspaceId: string, query: TemplateListQuery) =>
    [...templateQueryKeys.workspace(workspaceId), query] as const,
};
