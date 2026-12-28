import { paginationConstraints } from "@nexsignvault/contracts/pagination";
import { workspaceConstraints } from "@nexsignvault/contracts/workspace-constraints";

/**
 * Defines stable limits and defaults for envelope collection requests.
 *
 * @remarks
 * Pagination defaults and limits come from the shared pagination contract;
 * the workspace identifier bound remains available for request validation.
 *
 */
export const envelopeListConstraints = {
  ...paginationConstraints,
  maximumWorkspaceIdLength: workspaceConstraints.maximumIdLength,
} as const;
