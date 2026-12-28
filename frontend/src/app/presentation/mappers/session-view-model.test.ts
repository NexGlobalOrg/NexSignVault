import { expect, it } from "vitest";

import { mapSessionToViewModel } from "@/app/presentation/mappers/session-view-model.js";
import { CURRENT_SESSION_FIXTURE } from "@/test-fixtures/current-session.js";

it("maps only display-ready session identity and workspace labels", () => {
  const sessionViewModel = mapSessionToViewModel(CURRENT_SESSION_FIXTURE);
  expect(sessionViewModel).toEqual({
    user: {
      firstName: CURRENT_SESSION_FIXTURE.user.firstName,
      displayName: CURRENT_SESSION_FIXTURE.user.displayName,
      email: CURRENT_SESSION_FIXTURE.user.email,
      initials: CURRENT_SESSION_FIXTURE.user.initials,
    },
    activeWorkspace: {
      id: CURRENT_SESSION_FIXTURE.activeWorkspace.id,
      name: CURRENT_SESSION_FIXTURE.activeWorkspace.name,
      initials: CURRENT_SESSION_FIXTURE.activeWorkspace.initials,
      organizationName:
        CURRENT_SESSION_FIXTURE.activeWorkspace.organizationName,
    },
    workspaces: CURRENT_SESSION_FIXTURE.workspaces.map((workspace) => ({
      id: workspace.id,
      name: workspace.name,
      initials: workspace.initials,
      organizationName: workspace.organizationName,
    })),
    preferences: CURRENT_SESSION_FIXTURE.preferences,
  });
});
