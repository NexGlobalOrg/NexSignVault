import { currentSessionQueryKey } from "@/app/query/session-query-keys.js";
import { contactQueryKeys } from "@/modules/contacts/application/index.js";
import { documentQueryKeys } from "@/modules/documents/application/index.js";
import { envelopeQueryKeys } from "@/modules/envelopes/application/index.js";
import { globalSearchQueryKeys } from "@/modules/global-search/application/index.js";
import { templateQueryKeys } from "@/modules/templates/application/index.js";
import { revalidateQueryKeys } from "@/shared/query/revalidate-query-keys.js";

import type { QueryClient, QueryKey } from "@tanstack/react-query";

/**
 * Query key root identifier for workspace-scoped global search results.
 *
 * @remarks
 * Shared by the resource union and revalidation policy so envelope mutations
 * refresh search results with the same resource name.
 *
 */
const GLOBAL_SEARCH_RESOURCE = "global-search";

/**
 * Server-managed resources that own query cache entries.
 *
 * @remarks
 * Each member maps to one workspace-scoped query key root resolved by
 * `getServerResourceQueryKeys` during centralized revalidation.
 *
 */
export type ServerResource =
  | "contacts"
  | "documents"
  | "envelopes"
  | typeof GLOBAL_SEARCH_RESOURCE
  | "session"
  | "templates";

/**
 * Every server-managed mutation kind with an invalidation policy.
 *
 * @remarks
 * Each member must have an explicit entry in `serverMutationRevalidationPolicy`
 * so every successful mutation invalidates only the resources it changed.
 *
 */
export type ServerMutation =
  | "contactCreate"
  | "contactDuplicate"
  | "contactUpdate"
  | "documentDelete"
  | "documentDuplicate"
  | "documentRename"
  | "documentUpload"
  | "envelopeCreate"
  | "envelopeLifecycle"
  | "sessionPreferencesUpdate"
  | "templateCreate"
  | "templateDuplicate"
  | "templateUpdate";

/**
 * Central mapping from each server mutation to every affected resource.
 *
 * @remarks
 * Unrelated resources are intentionally excluded so mutations never trigger
 * global reloads. Envelope mutations also refresh workspace search results
 * because persisted envelope records are searchable.
 *
 */
export const serverMutationRevalidationPolicy: Readonly<
  Record<ServerMutation, readonly ServerResource[]>
> = {
  contactCreate: ["contacts"],
  contactDuplicate: ["contacts"],
  contactUpdate: ["contacts"],
  documentDelete: ["documents"],
  documentDuplicate: ["documents"],
  documentRename: ["documents"],
  documentUpload: ["documents"],
  envelopeCreate: ["envelopes", GLOBAL_SEARCH_RESOURCE],
  envelopeLifecycle: ["envelopes", GLOBAL_SEARCH_RESOURCE],
  sessionPreferencesUpdate: ["session"],
  templateCreate: ["templates"],
  templateDuplicate: ["templates"],
  templateUpdate: ["templates"],
};

/**
 * Resolves workspace-scoped query key roots for one affected resource.
 *
 * @remarks
 * Each resource maps to the workspace-scoped root owned by its feature query
 * key module, except session data which uses the application session key.
 *
 * @param resource - Server-managed resource to revalidate.
 *
 * @param workspaceId - Active workspace cache scope.
 *
 * @returns Query key roots matching every cached query of that resource.
 *
 */
export function getServerResourceQueryKeys(
  resource: ServerResource,
  workspaceId: string,
): readonly QueryKey[] {
  switch (resource) {
    case "contacts":
      return [contactQueryKeys.workspace(workspaceId)];
    case "documents":
      return [documentQueryKeys.workspace(workspaceId)];
    case "envelopes":
      return [envelopeQueryKeys.workspace(workspaceId)];
    case GLOBAL_SEARCH_RESOURCE:
      return [globalSearchQueryKeys.workspace(workspaceId)];
    case "session":
      return [currentSessionQueryKey(workspaceId)];
    case "templates":
      return [templateQueryKeys.workspace(workspaceId)];
  }
}

/**
 * Outcome of a centralized revalidation request.
 *
 * @remarks
 * The result reports failures instead of throwing so callers can keep the
 * originating mutation successful when a refetch fails.
 *
 */
export interface ServerRevalidationResult {
  /**
   * Affected resources whose invalidation or refetch failed.
   *
   * @remarks
   * Resources that revalidated successfully are omitted from this list.
   *
   */
  readonly failedResources: readonly ServerResource[];
}

/**
 * Invalidates and refetches every query affected by a successful mutation.
 *
 * @remarks
 * The helper invalidates matching workspace resource roots with refetching
 * enabled so affected active and cached queries revalidate through their API
 * query functions. Refetch failures are isolated per resource and returned
 * instead of thrown, keeping mutation success independent from refetch failure.
 *
 * @param queryClient - React Query client holding server state.
 *
 * @param options - Mutation kind and active workspace scope.
 *
 * @param options.mutation - Successful server mutation that changed data.
 *
 * @param options.workspaceId - Workspace whose affected queries must refresh.
 *
 * @returns Resources that failed to revalidate.
 *
 */
export async function revalidateServerState(
  queryClient: QueryClient,
  options: {
    /**
     * Successful server mutation that changed persisted data.
     *
     * @remarks
     * Selects the affected resources from `serverMutationRevalidationPolicy`.
     *
     */
    readonly mutation: ServerMutation;
    /**
     * Active workspace whose cached queries belong to the mutation scope.
     *
     * @remarks
     * Limits invalidation to query keys under this workspace identifier.
     *
     */
    readonly workspaceId: string;
  },
): Promise<ServerRevalidationResult> {
  const resources = serverMutationRevalidationPolicy[options.mutation];
  const outcomes = await Promise.all(
    resources.map(async (resource) => {
      const queryKeys = getServerResourceQueryKeys(
        resource,
        options.workspaceId,
      );
      const { failedQueryKeys } = await revalidateQueryKeys(
        queryClient,
        queryKeys,
      );
      return {
        failed: failedQueryKeys.length > 0,
        resource,
      };
    }),
  );
  const failedResources = outcomes
    .filter((outcome) => outcome.failed)
    .map((outcome) => outcome.resource);
  return { failedResources };
}
