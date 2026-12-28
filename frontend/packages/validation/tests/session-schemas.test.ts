import { expect, it } from "vitest";

import {
  currentSessionResponseSchema,
  type CurrentSessionResponse,
} from "@nexsignvault/validation/session";

/**
 * Permission used by valid and duplicate-permission session payloads.
 *
 * @remarks
 * Reusing one value ensures duplicate validation compares identical claims.
 *
 */
const ENVELOPE_MANAGEMENT_PERMISSION = "envelopes:manage";
/**
 * Valid workspace membership used by the session schema tests.
 *
 * @remarks
 * The session contract requires its active workspace to appear in memberships.
 *
 */
const ACTIVE_WORKSPACE: CurrentSessionResponse["activeWorkspace"] = {
  id: "workspace-1",
  name: "Example Studio",
  initials: "ES",
  organizationName: "Example Organization",
  role: "admin",
  plan: "business",
};

/**
 * Complete valid session used as the base for schema acceptance and rejection.
 *
 * @remarks
 * Individual tests override one field to isolate each validation rule.
 *
 */
const SESSION: CurrentSessionResponse = {
  user: {
    id: "user-1",
    firstName: "Taylor",
    lastName: "Reed",
    displayName: "Taylor Reed",
    email: "taylor.reed@example.test",
    initials: "TR",
  },
  activeWorkspace: ACTIVE_WORKSPACE,
  workspaces: [ACTIVE_WORKSPACE],
  permissions: [ENVELOPE_MANAGEMENT_PERMISSION],
  preferences: { language: "en", timeZone: { mode: "automatic" } },
};

it("accepts a complete current-session response", () => {
  expect(currentSessionResponseSchema.parse(SESSION)).toEqual(SESSION);
});

it("rejects unknown response properties and duplicate permissions", () => {
  expect(
    currentSessionResponseSchema.safeParse({
      ...SESSION,
      permissions: [
        ENVELOPE_MANAGEMENT_PERMISSION,
        ENVELOPE_MANAGEMENT_PERMISSION,
      ],
      internalMockMode: true,
    }).success,
  ).toBe(false);
});

it("requires the active workspace to be listed only once", () => {
  expect(
    currentSessionResponseSchema.safeParse({
      ...SESSION,
      activeWorkspace: { ...SESSION.activeWorkspace },
      workspaces: [SESSION.activeWorkspace, SESSION.activeWorkspace],
    }).success,
  ).toBe(false);
  expect(
    currentSessionResponseSchema.safeParse({
      ...SESSION,
      workspaces: [],
    }).success,
  ).toBe(false);
});

it("rejects unsupported workspace roles and locales", () => {
  expect(
    currentSessionResponseSchema.safeParse({
      ...SESSION,
      activeWorkspace: { ...SESSION.activeWorkspace, role: "superuser" },
    }).success,
  ).toBe(false);
  expect(
    currentSessionResponseSchema.safeParse({
      ...SESSION,
      preferences: { language: "fr" },
    }).success,
  ).toBe(false);
});

it("validates automatic and manual timezone preferences in session responses", () => {
  expect(
    currentSessionResponseSchema.safeParse({
      ...SESSION,
      preferences: {
        language: "en",
        timeZone: { mode: "manual", zone: "America/Sao_Paulo" },
      },
    }).success,
  ).toBe(true);
  expect(
    currentSessionResponseSchema.safeParse({
      ...SESSION,
      preferences: {
        language: "en",
        timeZone: { mode: "manual", zone: "UTC-03:00" },
      },
    }).success,
  ).toBe(false);
});

it("accepts non-empty partial session preference updates only", async () => {
  const { sessionPreferencesUpdateSchema } =
    await import("@nexsignvault/validation/session");
  expect(
    sessionPreferencesUpdateSchema.safeParse({
      timeZone: { mode: "manual", zone: "Asia/Kathmandu" },
    }).success,
  ).toBe(true);
  expect(
    sessionPreferencesUpdateSchema.safeParse({
      timeZone: { mode: "automatic" },
    }).success,
  ).toBe(true);
  expect(sessionPreferencesUpdateSchema.safeParse({}).success).toBe(false);
});
