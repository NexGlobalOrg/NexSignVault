import { afterEach, expect, it, vi } from "vitest";

import { sessionApi } from "@/app/adapters/http/session-api.js";
import { SessionRequestError } from "@/app/contracts/session-request-error.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";
import { CURRENT_SESSION_FIXTURE } from "@/test-fixtures/current-session.js";

/**
 * Workspace scope supplied by this adapter test.
 *
 * @remarks
 * The request and active session fixture use the same selected workspace.
 *
 */
const config = vi.hoisted(() => ({ workspaceId: "workspace-a" }));
/**
 * Canonical session endpoint used by reads and preference updates.
 *
 * @remarks
 * Assertions verify both the GET and PATCH request target.
 *
 */
const SESSION_URL = "/api/v1/session";

vi.mock("@/config/app-config.js", () => ({
  getAppConfig: () => ({ workspaceId: config.workspaceId }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("sends the active workspace scope and returns validated session data", async () => {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(Response.json(CURRENT_SESSION_FIXTURE));
  vi.stubGlobal("fetch", fetchMock);

  const session = await sessionApi.getCurrentSession(
    new AbortController().signal,
  );
  const [url, init] = fetchMock.mock.calls[0] ?? [];
  const headers = new Headers(init?.headers);

  expect(session).toEqual(CURRENT_SESSION_FIXTURE);
  expect(url).toBe(SESSION_URL);
  expect(headers.get("X-Workspace-Id")).toBe(config.workspaceId);
});

it("updates the session language preference through PATCH", async () => {
  const updated = {
    ...CURRENT_SESSION_FIXTURE,
    preferences: { language: "pt-BR" as const },
  };
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(Response.json(updated));
  vi.stubGlobal("fetch", fetchMock);

  await expect(
    sessionApi.updatePreferences(
      { language: "pt-BR" },
      new AbortController().signal,
    ),
  ).resolves.toEqual(updated);
  const [url, init] = fetchMock.mock.calls[0] ?? [];
  expect(url).toBe(SESSION_URL);
  expect(init?.method).toBe("PATCH");
  expect(init?.body).toBe(JSON.stringify({ language: "pt-BR" }));
});

it("rejects malformed session responses with a stable API failure", async () => {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(Response.json({ user: { displayName: "Unexpected" } }));
  vi.stubGlobal("fetch", fetchMock);

  await expect(
    sessionApi.getCurrentSession(new AbortController().signal),
  ).rejects.toMatchObject({
    failure: {
      errorCode: frontendErrorCodes.invalidApiResponse,
      fieldErrors: [],
    },
    name: new SessionRequestError({
      errorCode: frontendErrorCodes.invalidApiResponse,
      fieldErrors: [],
    }).name,
  });
});

it("rejects session data for a different workspace scope", async () => {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
    Response.json({
      ...CURRENT_SESSION_FIXTURE,
      activeWorkspace: {
        ...CURRENT_SESSION_FIXTURE.activeWorkspace,
        id: "another-workspace",
      },
    }),
  );
  vi.stubGlobal("fetch", fetchMock);

  await expect(
    sessionApi.getCurrentSession(new AbortController().signal),
  ).rejects.toMatchObject({
    failure: { errorCode: frontendErrorCodes.invalidApiResponse },
  });
});
