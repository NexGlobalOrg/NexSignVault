import { expect, it, vi } from "vitest";

import { ErrorCodes } from "@nexsignvault/contracts";
import type { SessionPreferences } from "@nexsignvault/validation/session";

import { createSessionController } from "@/session/application/session-controller.js";
import type { SessionPreferenceStore } from "@/session/application/session-preference-store.js";

/**
 * Stable demo workspace used to test an authorized session request.
 *
 * @remarks
 * The workspace is defined by the mock-backend's initial membership fixture.
 *
 */
const DEMO_WORKSPACE_ID = "demo-workspace";
/**
 * Preference store used by read-only session behavior cases.
 *
 * @remarks
 * These tests do not persist a preference.
 *
 */
const emptyStore: SessionPreferenceStore = {
  read: vi.fn().mockResolvedValue(null),
  write: vi.fn().mockResolvedValue(undefined),
};
/**
 * Read-only controller with an empty preference store.
 *
 * @remarks Tests that mutate preferences create their own isolated controller.
 *
 */
const controller = createSessionController(emptyStore);
/**
 * Another authorized workspace for the same demonstration user.
 *
 * @remarks Preference reads must use the user identity across workspaces.
 *
 */
const secondaryWorkspace = "north-consulting";

it("returns validated session identity and workspace memberships", async () => {
  const result = await controller.get(DEMO_WORKSPACE_ID);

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
      expect.objectContaining({ id: secondaryWorkspace }),
    ]),
  });
});

it("denies session access to an unknown workspace", async () => {
  const result = await controller.get("unknown-workspace");

  expect(result).toEqual({
    body: expect.objectContaining({
      errorCode: ErrorCodes.WorkspaceAccessDenied,
      status: 403,
    }),
    contentType: "application/problem+json",
    status: 403,
  });
});

it("denies requests with no workspace scope", async () => {
  const result = await controller.get(null);
  expect(result.status).toBe(403);
});

it("persists a supported session language preference and rejects unsupported values", async () => {
  const savedPreferences: SessionPreferences = {
    language: "en",
    timeZone: { mode: "automatic" },
  };
  const store: SessionPreferenceStore = {
    read: vi.fn().mockResolvedValue(savedPreferences),
    write: vi.fn().mockImplementation(async (_userId, update) => {
      Object.assign(savedPreferences, update);
    }),
  };
  const subject = createSessionController(store);
  const updated = await subject.updatePreferences(DEMO_WORKSPACE_ID, {
    language: "pt-BR",
  });
  expect(updated.status).toBe(200);
  expect(updated.body).toMatchObject({
    preferences: { language: "pt-BR" },
  });
  const otherWorkspace = await subject.get(secondaryWorkspace);
  expect(otherWorkspace.body).toMatchObject({
    preferences: { language: "pt-BR" },
  });
  const invalid = await subject.updatePreferences(DEMO_WORKSPACE_ID, {
    language: "fr",
  });
  expect(invalid.status).toBe(422);
  expect(store.write).toHaveBeenCalledWith(AUTHENTICATED_USER, {
    language: "pt-BR",
  });
});

/**
 * Manual IANA zone persisted by the session preference fixture.
 *
 * @remarks The canonicalized spelling is accepted and returned unchanged by the contract.
 *
 */
const KATHMANDU_ZONE = "Asia/Kathmandu";
/**
 * Authenticated user identifier used by controller assertions.
 *
 * @remarks Store calls must be scoped to this user identity.
 *
 */
const AUTHENTICATED_USER = "user-alex-morgan";

it("persists a manual timezone preference without replacing language", async () => {
  const preferences: SessionPreferences = {
    language: "pt-BR",
    timeZone: { mode: "automatic" },
  };
  const store: SessionPreferenceStore = {
    read: vi.fn().mockResolvedValue(preferences),
    write: vi.fn().mockImplementation(async (_userId, update) => {
      Object.assign(preferences, update);
    }),
  };
  const subject = createSessionController(store);
  const updated = await subject.updatePreferences(DEMO_WORKSPACE_ID, {
    timeZone: { mode: "manual", zone: KATHMANDU_ZONE },
  });
  expect(updated.status).toBe(200);
  expect(updated.body).toMatchObject({
    preferences: {
      language: "pt-BR",
      timeZone: { mode: "manual", zone: KATHMANDU_ZONE },
    },
  });
  expect(store.write).toHaveBeenCalledWith(AUTHENTICATED_USER, {
    timeZone: { mode: "manual", zone: KATHMANDU_ZONE },
  });
});

it("returns a stable error when preference persistence fails", async () => {
  const storageError = new Error("storage unavailable");
  const store: SessionPreferenceStore = {
    read: vi.fn().mockRejectedValue(storageError),
    write: vi.fn().mockRejectedValue(storageError),
  };
  const subject = createSessionController(store);
  const readResult = await subject.get(DEMO_WORKSPACE_ID);
  expect(readResult.body).toMatchObject({
    errorCode: ErrorCodes.InternalServerError,
  });
  const writeResult = await subject.updatePreferences(DEMO_WORKSPACE_ID, {
    language: "pt-BR",
  });
  expect(writeResult.status).toBe(500);
});
