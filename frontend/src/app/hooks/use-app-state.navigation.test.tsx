import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { AppDependencies } from "@/app/contracts/app-dependencies.js";
import { SessionRequestError } from "@/app/contracts/session-request-error.js";
import { useAppState } from "@/app/hooks/use-app-state.js";
import { createAppStateTestWrapper } from "@/app/hooks/use-app-state.test-support.js";
import { AppSections } from "@/app/navigation.js";
import { EnvelopeDisplayStatuses } from "@/modules/envelopes/presentation/index.js";
import { CURRENT_SESSION_FIXTURE } from "@/test-fixtures/current-session.js";

import type { Mock } from "vitest";

/**
 * Mutable configuration fixture for initial workspace resolution.
 *
 * @remarks The adapter and cache must agree on the validated workspace.
 *
 */
const config = vi.hoisted<{
  /**
   * Optional initial workspace scope.
   *
   * @remarks Undefined requests resolution from the validated session.
   *
   */
  workspaceId: string | undefined;
  /**
   * Records adoption of the session-provided workspace.
   *
   * @remarks Tests assert the HTTP configuration receives the new scope.
   *
   */
  setWorkspace: Mock<(workspaceId: string) => void>;
}>(() => ({
  workspaceId: "workspace-a",
  setWorkspace: vi.fn(),
}));

vi.mock("@/config/app-config.js", () => ({
  getAppConfig: () => ({ workspaceId: config.workspaceId }),
  setRuntimeWorkspaceId: (workspaceId: string) => {
    config.workspaceId = workspaceId;
    config.setWorkspace(workspaceId);
  },
}));

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  config.workspaceId = CURRENT_SESSION_FIXTURE.activeWorkspace.id;
  config.setWorkspace.mockReset();
});

it("uses the validated session workspace when configuration omits a scope", async () => {
  config.workspaceId = undefined;
  window.history.replaceState(null, "", "/documents?view=grid#top");
  const dependencies = {
    createEnvelope: vi.fn(),
    getCurrentSession: vi.fn().mockResolvedValue(CURRENT_SESSION_FIXTURE),
    listEnvelopes: vi.fn().mockReturnValue(new Promise(vi.fn())),
    searchGlobal: vi.fn(),
  } as unknown as AppDependencies;
  const { result } = renderHook(() => useAppState(dependencies), {
    wrapper: createAppStateTestWrapper(),
  });
  await waitFor(() => {
    expect(result.current.workspaceId).toBe(
      CURRENT_SESSION_FIXTURE.activeWorkspace.id,
    );
  });
  expect(config.setWorkspace).toHaveBeenCalledWith(
    CURRENT_SESSION_FIXTURE.activeWorkspace.id,
  );
  expect(result.current.section).toBe(AppSections.Documents);
  expect(window.location.search + window.location.hash).toBe("?view=grid#top");
});

it("keeps the requested route while session restoration is pending", () => {
  const requestedUrl = "/envelopes?view=list#top";
  window.history.replaceState(null, "", requestedUrl);
  const dependencies = {
    createEnvelope: vi.fn(),
    getCurrentSession: vi.fn().mockReturnValue(new Promise(vi.fn())),
    listEnvelopes: vi.fn().mockReturnValue(new Promise(vi.fn())),
    searchGlobal: vi.fn(),
  } as unknown as AppDependencies;
  const { result } = renderHook(() => useAppState(dependencies), {
    wrapper: createAppStateTestWrapper(),
  });
  expect(result.current.isSessionPending).toBe(true);
  expect(dependencies.listEnvelopes).not.toHaveBeenCalled();
  expect(result.current.section).toBe(AppSections.Envelopes);
  expect(
    window.location.pathname + window.location.search + window.location.hash,
  ).toBe(requestedUrl);
});

it("sends pagination restored from the URL to the envelope port", async () => {
  const page = 3;
  const pageSize = 50;
  window.history.replaceState(
    null,
    "",
    `/envelopes?page=${page}&pageSize=${pageSize}&sortBy=title&sortOrder=asc&status=draft#list`,
  );
  const listEnvelopes = vi.fn().mockReturnValue(new Promise(vi.fn()));
  const dependencies = {
    createEnvelope: vi.fn(),
    getCurrentSession: vi.fn().mockResolvedValue(CURRENT_SESSION_FIXTURE),
    listEnvelopes,
    searchGlobal: vi.fn(),
  } as unknown as AppDependencies;
  const { result } = renderHook(() => useAppState(dependencies), {
    wrapper: createAppStateTestWrapper(),
  });
  await waitFor(() => {
    expect(listEnvelopes).toHaveBeenCalledWith(
      expect.objectContaining({
        page,
        pageSize,
        sortBy: "title",
        sortOrder: "asc",
        status: ["draft"],
      }),
      expect.any(AbortSignal),
    );
  });
  expect(result.current.page).toBe(page);
  expect(result.current.activeFilter).toBe(EnvelopeDisplayStatuses.Draft);
  expect(window.location.hash).toBe("#list");
  act(() => {
    result.current.onFilter(EnvelopeDisplayStatuses.Completed);
  });
  expect(result.current.page).toBe(1);
  expect(new URLSearchParams(window.location.search).get("status")).toBe(
    "completed",
  );
  act(() => {
    window.history.replaceState(null, "", "/envelopes?status=draft#list");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  expect(result.current.activeFilter).toBe(EnvelopeDisplayStatuses.Draft);
});

it.each([
  "UNAUTHENTICATED",
  "PERMISSION_DENIED",
  "WORKSPACE_NOT_FOUND",
] as const)("does not request workspace data after %s", async (errorCode) => {
  const listEnvelopes = vi.fn();
  const dependencies = {
    createEnvelope: vi.fn(),
    getCurrentSession: vi
      .fn()
      .mockRejectedValue(
        new SessionRequestError({ errorCode, fieldErrors: [] }),
      ),
    listEnvelopes,
    searchGlobal: vi.fn(),
  } as unknown as AppDependencies;
  const { result } = renderHook(() => useAppState(dependencies), {
    wrapper: createAppStateTestWrapper(),
  });
  await waitFor(() => {
    expect(result.current.sessionErrorCode).toBe(errorCode);
  });
  expect(listEnvelopes).not.toHaveBeenCalled();
});
