import type { CurrentSessionResponse } from "@nexsignvault/validation/session";

/**
 * Active workspace shared by current-session test scenarios.
 *
 * @remarks
 * The session schema requires the active workspace to appear in memberships.
 *
 */
const ACTIVE_WORKSPACE: CurrentSessionResponse["activeWorkspace"] = {
  id: "workspace-a",
  name: "Example Studio",
  initials: "ES",
  organizationName: "Example Organization",
  role: "admin",
  plan: "business",
};

/**
 * Alternate workspace fixture used to verify workspace switching.
 *
 * @remarks
 * It is a distinct accessible membership in session and popover tests.
 *
 */
const NORTH_WORKSPACE: CurrentSessionResponse["activeWorkspace"] = {
  id: "north-consulting",
  name: "North Consulting",
  initials: "NC",
  organizationName: "North Organization",
  role: "member",
  plan: "free",
};

/**
 * Valid session response used by UI and application-hook tests.
 *
 * @remarks
 * Keeping identity fixture data centralized avoids drift between shell tests.
 *
 */
export const CURRENT_SESSION_FIXTURE: CurrentSessionResponse = {
  user: {
    id: "user-1",
    firstName: "Taylor",
    lastName: "Reed",
    displayName: "Taylor Reed",
    email: "taylor.reed@example.test",
    initials: "TR",
  },
  activeWorkspace: ACTIVE_WORKSPACE,
  workspaces: [ACTIVE_WORKSPACE, NORTH_WORKSPACE],
  permissions: [],
  preferences: { language: "en", timeZone: { mode: "automatic" } },
};
