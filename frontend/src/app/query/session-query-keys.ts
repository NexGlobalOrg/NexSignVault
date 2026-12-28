/**
 * Builds the React Query key for one workspace-scoped current session.
 *
 * @remarks
 * The same key is used to seed the restored session before the app mounts and
 * to revalidate session preferences after a successful update.
 *
 * @param workspaceId - Active workspace request scope.
 *
 * @returns Stable query key for the workspace session context.
 *
 */
export function currentSessionQueryKey(workspaceId: string) {
  return ["current-session", workspaceId] as const;
}
