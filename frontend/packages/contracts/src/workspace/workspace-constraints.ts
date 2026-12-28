/**
 * Shared limits for workspace identifiers across every workspace-scoped API.
 *
 * @remarks
 * Runtime validation and OpenAPI parameters consume these values instead of
 * declaring endpoint-specific workspace length constants.
 *
 */
export const workspaceConstraints = {
  maximumIdLength: 128,
} as const;
