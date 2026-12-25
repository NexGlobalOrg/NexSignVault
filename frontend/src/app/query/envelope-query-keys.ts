import type { ListEnvelopesQuery } from "@nexsignvault/validation/envelopes";

/**
 * Defines stable cache keys for workspace-scoped envelope server state.
 *
 * @remarks
 * The workspace identifier precedes operation parameters to support scoped
 * invalidation after mutations.
 *
 */
export const envelopeQueryKeys = {
  all: ["envelopes"] as const,
  workspace: (workspaceId: string) =>
    [...envelopeQueryKeys.all, workspaceId] as const,
  list: (workspaceId: string, query: ListEnvelopesQuery) =>
    [...envelopeQueryKeys.workspace(workspaceId), "list", query] as const,
};
