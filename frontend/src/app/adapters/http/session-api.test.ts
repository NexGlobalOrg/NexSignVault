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
const config = vi.hoisted<{
  /**
   * Optional requested workspace for the session request.
   *
   * @remarks Tests omit it to exercise server-selected workspace resolution.
   *
   */
  workspaceId: string | undefined;
}>(() => ({
  workspaceId: "workspace-a",
}));
/**
 * Canonical session endpoint used by reads and preference updates.
 *
 * @remarks
 * Assertions verify both the GET and PATCH request target.
 *
 */
const SESSION_URL = "/api/v1/session";

/**
 * Header carrying the selected workspace scope to the session endpoint.
 *
 * @remarks It is omitted until a workspace has been selected.
 *
 */
const workspaceHeader = "X-Workspace-Id";

vi.mock("@/config/app-config.js", () => ({
  getAppConfig: () => ({ workspaceId: config.workspaceId }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  config.workspaceId = CURRENT_SESSION_FIXTURE.activeWorkspace.id;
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
  expect(headers.get(workspaceHeader)).toBe(config.workspaceId);
});

it("accepts the server-selected workspace when no scope was configured", async () => {
  config.workspaceId = undefined;
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(Response.json(CURRENT_SESSION_FIXTURE));
  vi.stubGlobal("fetch", fetchMock);
  const session = await sessionApi.getCurrentSession(
    new AbortController().signal,
  );
  expect(session.activeWorkspace.id).toBe(
    CURRENT_SESSION_FIXTURE.activeWorkspace.id,
  );
  expect(
    new Headers(fetchMock.mock.calls[0]?.[1]?.headers).has(workspaceHeader),
  ).toBe(false);
});

it("updates the session language preference through PATCH", async () => {
  const updated = {
    ...CURRENT_SESSION_FIXTURE,
    preferences: {
      language: "pt-BR" as const,
      timeZone: { mode: "automatic" as const },
    },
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

it("updates a Manual timezone through the authenticated session endpoint", async () => {
  const selectedTimeZone = {
    mode: "manual" as const,
    zone: "America/New_York",
  };
  const updated = {
    ...CURRENT_SESSION_FIXTURE,
    preferences: {
      ...CURRENT_SESSION_FIXTURE.preferences,
      timeZone: selectedTimeZone,
    },
  };
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(Response.json(updated));
  vi.stubGlobal("fetch", fetchMock);

  await expect(
    sessionApi.updatePreferences(
      { timeZone: selectedTimeZone },
      new AbortController().signal,
    ),
  ).resolves.toEqual(updated);
  expect(fetchMock.mock.calls[0]?.[1]?.body).toBe(
    JSON.stringify({ timeZone: selectedTimeZone }),
  );
});

it("rejects invalid timezone identifiers before making a request", async () => {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", fetchMock);

  await expect(
    sessionApi.updatePreferences(
      { timeZone: { mode: "manual", zone: "UTC-05:00" } },
      new AbortController().signal,
    ),
  ).rejects.toMatchObject({
    failure: { errorCode: frontendErrorCodes.invalidApiResponse },
  });
  expect(fetchMock).not.toHaveBeenCalled();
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

it("reports a timed out session request", async () => {
  const deadline = new AbortController();
  vi.spyOn(AbortSignal, "timeout").mockReturnValue(deadline.signal);
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>().mockImplementation(async () => {
      await Promise.resolve();
      throw new DOMException("timed out", "TimeoutError");
    }),
  );
  const result = sessionApi.getCurrentSession(new AbortController().signal);
  deadline.abort(new DOMException("timed out", "TimeoutError"));
  await expect(result).rejects.toMatchObject({
    failure: { errorCode: frontendErrorCodes.requestTimeout },
  });
});
