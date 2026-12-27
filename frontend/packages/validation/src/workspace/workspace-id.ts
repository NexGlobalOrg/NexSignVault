import { z } from "zod";

import { workspaceConstraints } from "@nexsignvault/contracts";

/**
 * Validates a workspace identifier from the required HTTP header.
 *
 * @remarks
 * Whitespace-only and overlong workspace identifiers are rejected.
 *
 */
export const workspaceIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(workspaceConstraints.maximumIdLength)
  .regex(/\S/);
