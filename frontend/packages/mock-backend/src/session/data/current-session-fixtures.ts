import type { CurrentSessionResponse } from "@nexsignvault/validation/session";

/**
 * Organization and workspace label shared by the primary demo membership.
 *
 * @remarks
 * A single source keeps the fixture's display and organization names aligned.
 *
 */
const primaryWorkspaceName = "Acme Studio";
/**
 * Organization and workspace label shared by the secondary membership.
 *
 * @remarks
 * The value represents a distinct membership for workspace-switching demos.
 *
 */
const secondaryWorkspaceName = "North Consulting";

/**
 * Workspace memberships available to the authenticated demonstration user.
 *
 * @remarks
 * These records are owned by mock-backend and never imported by the UI.
 *
 */
const demoWorkspaces: CurrentSessionResponse["workspaces"] = [
  {
    id: "demo-workspace",
    name: primaryWorkspaceName,
    initials: "AS",
    organizationName: primaryWorkspaceName,
    role: "admin",
    plan: "business",
  },
  {
    id: "north-consulting",
    name: secondaryWorkspaceName,
    initials: "NC",
    organizationName: secondaryWorkspaceName,
    role: "member",
    plan: "free",
  },
];

/**
 * Creates a session response for an accessible workspace.
 *
 * @remarks
 * Identity, preferences, and workspace memberships remain centralized in the
 * mock API infrastructure.
 *
 * @param workspaceId - Workspace selected by the request header.
 *
 * @returns A validated session context or undefined when access is denied.
 *
 */
export function getDemoCurrentSession(
  workspaceId: string,
): CurrentSessionResponse | undefined {
  const activeWorkspace = demoWorkspaces.find(
    (workspace) => workspace.id === workspaceId,
  );
  const hasWorkspaceAccess = activeWorkspace !== undefined;

  if (!hasWorkspaceAccess) {
    return undefined;
  }
  const canManageWorkspace = activeWorkspace.role === "admin";

  return {
    user: {
      id: "user-alex-morgan",
      firstName: "Alex",
      lastName: "Morgan",
      displayName: "Alex Morgan",
      email: "alex.morgan@example.test",
      initials: "AM",
    },
    activeWorkspace,
    workspaces: demoWorkspaces,
    permissions: canManageWorkspace
      ? ["contacts:manage", "documents:manage", "envelopes:manage"]
      : ["contacts:read", "documents:read", "envelopes:read"],
    preferences: { language: "en", timeZone: { mode: "automatic" } },
  };
}
