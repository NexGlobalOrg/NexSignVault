import { expect, it } from "vitest";

import { ErrorCodes } from "@nexsignvault/contracts";

import { createSessionController } from "@/session/application/session-controller.js";

/**
 * Stable demo workspace used to test an authorized session request.
 *
 * @remarks
 * The workspace is defined by the mock-backend's initial membership fixture.
 *
 */
const DEMO_WORKSPACE_ID = "demo-workspace";
/**
 * Controller instance shared by read-only session behavior cases.
 *
 * @remarks
 * The operation has no mutable state between calls.
 *
 */
const controller = createSessionController();

it("returns validated session identity and workspace memberships", () => {
  const result = controller.get(DEMO_WORKSPACE_ID);

  expect(result.status).toBe(200);
  expect(result.contentType).toBe("application/json");
  expect(result.body).toMatchObject({
    user: {
      displayName: "Alex Morgan",
      email: "alex.morgan@example.test",
    },
    activeWorkspace: {
      id: DEMO_WORKSPACE_ID,
      name: "Acme Studio",
    },
    workspaces: expect.arrayContaining([
      expect.objectContaining({ id: "north-consulting" }),
    ]),
  });
});

it("denies session access to an unknown workspace", () => {
  const result = controller.get("unknown-workspace");

  expect(result).toEqual({
    body: expect.objectContaining({
      errorCode: ErrorCodes.WorkspaceAccessDenied,
      status: 403,
    }),
    contentType: "application/problem+json",
    status: 403,
  });
});

it("denies requests with no workspace scope", () => {
  expect(controller.get(null).status).toBe(403);
});

it("persists a supported session language preference and rejects unsupported values", () => {
  const updated = controller.updatePreferences(DEMO_WORKSPACE_ID, {
    language: "pt-BR",
  });
  expect(updated.status).toBe(200);
  expect(updated.body).toMatchObject({
    preferences: { language: "pt-BR" },
  });
  expect(controller.get(DEMO_WORKSPACE_ID).body).toMatchObject({
    preferences: { language: "pt-BR" },
  });
  expect(
    controller.updatePreferences(DEMO_WORKSPACE_ID, { language: "fr" }).status,
  ).toBe(422);
});
