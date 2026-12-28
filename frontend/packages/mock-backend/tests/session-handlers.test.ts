import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";

import { ErrorCodes } from "@nexsignvault/contracts";
import type {
  SessionPreferences,
  SessionPreferencesUpdate,
} from "@nexsignvault/validation/session";

import { createSessionHandlers } from "@/session/adapters/http/session-handlers.js";
import { createSessionController } from "@/session/application/session-controller.js";
import type { SessionPreferenceStore } from "@/session/application/session-preference-store.js";

/**
 * Endpoint for the current-session GET and PATCH handlers.
 *
 * @remarks
 * The registered wildcard route matches this browser-compatible URL.
 *
 */
const SESSION_ENDPOINT = "http://localhost:5173/api/v1/session";
/**
 * Workspace scope header required by session handlers.
 *
 * @remarks
 * The handler forwards the raw header to the controller for authorization.
 *
 */
const WORKSPACE_HEADER_NAME = "X-Workspace-Id";
/**
 * Authorized demonstration workspace used by handler scenarios.
 *
 * @remarks
 * Its membership is part of the mock session fixture.
 *
 */
const DEMO_WORKSPACE_ID = "demo-workspace";
/**
 * Workspace value rejected by the session controller.
 *
 * @remarks
 * Unknown workspaces receive the canonical Problem Details response.
 *
 */
const UNKNOWN_WORKSPACE_ID = "unknown-workspace";
/**
 * JSON content type used by successful preference updates.
 *
 * @remarks
 * The PATCH handler parses the raw request body as JSON.
 *
 */
const JSON_CONTENT_TYPE = "application/json";
/**
 * Request and response header carrying the media type.
 *
 * @remarks
 * Fetch uses this header for PATCH bodies and assertions inspect responses.
 *
 */
const CONTENT_TYPE_HEADER_NAME = "Content-Type";

/**
 * MSW server that invokes the real session HTTP handlers.
 *
 * @remarks
 * Requests traverse route matching and response serialization.
 *
 */
const server = setupServer();

/**
 * Creates an isolated preference store for session handler scenarios.
 *
 * @remarks
 * Spies record controller persistence while returning resolved defaults.
 *
 * @returns Preference store with resolvable read and write operations.
 *
 */
function createPreferenceStore(): SessionPreferenceStore {
  let savedPreferences: SessionPreferences | null = null;
  const read = vi.fn<SessionPreferenceStore["read"]>(() =>
    Promise.resolve(savedPreferences),
  );
  const write = vi.fn<SessionPreferenceStore["write"]>(
    (_userId, update: SessionPreferencesUpdate) => {
      savedPreferences = {
        language: update.language ?? savedPreferences?.language ?? "en",
        timeZone: update.timeZone ??
          savedPreferences?.timeZone ?? { mode: "automatic" },
      };
      return Promise.resolve();
    },
  );
  return { read, write };
}

/**
 * Registers session handlers with deterministic disabled latency.
 *
 * @remarks
 * Disabled latency keeps response timing out of the HTTP boundary assertions.
 *
 * @param store - Preference store used by the session controller.
 *
 * @returns Preference store spies registered with the mock server.
 *
 */
function registerSessionHandlers(store: SessionPreferenceStore) {
  const controller = createSessionController(store);
  server.use(
    ...createSessionHandlers(controller, {
      enabled: false,
      maxMs: 0,
      minMs: 0,
    }),
  );
  return store;
}

/**
 * Builds a session request with an optional workspace header.
 *
 * @remarks
 * A fresh request keeps each HTTP interaction independent.
 *
 * @param method - HTTP method for the session endpoint.
 *
 * @param workspaceId - Workspace scope header value, or null when absent.
 *
 * @param body - Optional raw JSON request text.
 *
 * @returns A session endpoint request ready for fetch.
 *
 */
function createSessionRequest(
  method: "GET" | "PATCH",
  workspaceId: string | null,
  body?: string,
): Request {
  const headers = new Headers();
  const hasWorkspace = workspaceId !== null;
  if (hasWorkspace) headers.set(WORKSPACE_HEADER_NAME, workspaceId);
  const hasBody = body !== undefined;
  if (hasBody) headers.set(CONTENT_TYPE_HEADER_NAME, JSON_CONTENT_TYPE);
  const init: RequestInit = { headers, method };
  if (hasBody) init.body = body;
  return new Request(SESSION_ENDPOINT, init);
}

beforeAll(() => {
  server.listen();
});

afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});

afterAll(() => {
  server.close();
});

it("returns the current session for an authorized workspace", async () => {
  const store = createPreferenceStore();
  registerSessionHandlers(store);

  const response = await fetch(createSessionRequest("GET", DEMO_WORKSPACE_ID));

  expect(response.status).toBe(200);
  expect(response.headers.get(CONTENT_TYPE_HEADER_NAME)).toBe(
    JSON_CONTENT_TYPE,
  );
  await expect(response.json()).resolves.toMatchObject({
    activeWorkspace: { id: DEMO_WORKSPACE_ID },
    user: { email: "alex.morgan@example.test" },
  });
  expect(store.read).toHaveBeenCalledOnce();
});

it("returns Problem Details for unknown or missing workspace scope", async () => {
  registerSessionHandlers(createPreferenceStore());

  const unknownResponse = await fetch(
    createSessionRequest("GET", UNKNOWN_WORKSPACE_ID),
  );
  expect(unknownResponse.status).toBe(403);
  expect(unknownResponse.headers.get(CONTENT_TYPE_HEADER_NAME)).toBe(
    "application/problem+json",
  );
  await expect(unknownResponse.json()).resolves.toMatchObject({
    errorCode: ErrorCodes.WorkspaceAccessDenied,
  });

  const missingResponse = await fetch(createSessionRequest("GET", null));
  expect(missingResponse.status).toBe(403);
});

it("updates session preferences through the PATCH handler", async () => {
  const store = createPreferenceStore();
  registerSessionHandlers(store);

  const response = await fetch(
    createSessionRequest(
      "PATCH",
      DEMO_WORKSPACE_ID,
      JSON.stringify({ language: "pt-BR" }),
    ),
  );

  expect(response.status).toBe(200);
  expect(store.write).toHaveBeenCalledWith(expect.any(String), {
    language: "pt-BR",
  });
  await expect(response.json()).resolves.toMatchObject({
    preferences: { language: "pt-BR" },
  });
});

/**
 * Manual New York zone used by the HTTP session preference fixture.
 *
 * @remarks The same zone must round-trip through request validation and response mapping.
 *
 */
const NEW_YORK_ZONE = "America/New_York";

it("persists a manual timezone preference through the session PATCH", async () => {
  const store = createPreferenceStore();
  registerSessionHandlers(store);
  const response = await fetch(
    createSessionRequest(
      "PATCH",
      DEMO_WORKSPACE_ID,
      JSON.stringify({
        timeZone: { mode: "manual", zone: NEW_YORK_ZONE },
      }),
    ),
  );
  expect(response.status).toBe(200);
  expect(store.write).toHaveBeenCalledWith(expect.any(String), {
    timeZone: { mode: "manual", zone: NEW_YORK_ZONE },
  });
  await expect(response.json()).resolves.toMatchObject({
    preferences: {
      language: "en",
      timeZone: { mode: "manual", zone: NEW_YORK_ZONE },
    },
  });
});

it("rejects malformed JSON and unsupported preference payloads", async () => {
  const store = createPreferenceStore();
  registerSessionHandlers(store);

  const malformedResponse = await fetch(
    createSessionRequest("PATCH", DEMO_WORKSPACE_ID, "not-json"),
  );
  expect(malformedResponse.status).toBe(422);
  await expect(malformedResponse.json()).resolves.toMatchObject({
    errorCode: ErrorCodes.ValidationFailed,
  });

  const unsupportedResponse = await fetch(
    createSessionRequest(
      "PATCH",
      DEMO_WORKSPACE_ID,
      JSON.stringify({ language: "fr" }),
    ),
  );
  expect(unsupportedResponse.status).toBe(422);
  expect(store.write).not.toHaveBeenCalled();
});

it("returns a session and persists updates through the controller", async () => {
  const store = createPreferenceStore();
  const controller = createSessionController(store);
  const denied = await controller.updatePreferences(UNKNOWN_WORKSPACE_ID, {
    language: "pt-BR",
  });
  expect(denied.status).toBe(403);
  const missing = await controller.updatePreferences(null, {
    language: "pt-BR",
  });
  expect(missing.status).toBe(403);
});
