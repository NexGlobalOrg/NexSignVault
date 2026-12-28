import type { CurrentSessionResponse } from "@nexsignvault/validation/session";

import type { SessionViewModel } from "@/app/presentation/models/session-view-model.js";

/**
 * Maps validated session data to the app-shell display contract.
 *
 * @remarks
 * Display-ready labels and presentation preferences are retained; transport-only
 * memberships and permission claims stay out until a user-facing capability needs them.
 *
 * @param session - Current session response already validated by its adapter.
 *
 * @returns Display-ready user, workspace labels, and presentation preferences.
 *
 */
export function mapSessionToViewModel(
  session: CurrentSessionResponse,
): SessionViewModel {
  return {
    user: {
      firstName: session.user.firstName,
      displayName: session.user.displayName,
      email: session.user.email,
      initials: session.user.initials,
    },
    activeWorkspace: {
      id: session.activeWorkspace.id,
      name: session.activeWorkspace.name,
      initials: session.activeWorkspace.initials,
      organizationName: session.activeWorkspace.organizationName,
    },
    workspaces: session.workspaces.map((workspace) => ({
      id: workspace.id,
      name: workspace.name,
      initials: workspace.initials,
      organizationName: workspace.organizationName,
    })),
    preferences: session.preferences,
  };
}
