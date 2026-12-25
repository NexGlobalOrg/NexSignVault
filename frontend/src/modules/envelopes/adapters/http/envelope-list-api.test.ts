import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";

import { ErrorCodes } from "@nexsignvault/contracts";

import { getAppConfig } from "@/config/app-config.js";
import { listEnvelopes } from "@/modules/envelopes/adapters/http/envelope-list-api.js";
import type { EnvelopeListQueryError } from "@/modules/envelopes/application/index.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";

/**
 * Collection endpoint used by list-adapter tests.
 *
 * @remarks
 * It matches the URL resolved by the web application's mock configuration.
 *
 */
const ENVELOPE_LIST_ENDPOINT = "http://localhost:5173/api/v1/envelopes";

/**
 * Standard JSON media type for successful collection responses.
 *
 * @remarks
 * The adapter requires this type before validating response data.
 *
 */
const JSON_CONTENT_TYPE = "application/json";

/**
 * Problem Details media type for API failure responses.
 *
 * @remarks
 * The adapter normalizes error codes only from this content type.
 *
 */
const PROBLEM_CONTENT_TYPE = "application/problem+json";

/**
 * Identifies the successful collection status.
 *
 * @remarks
 * The adapter requires this status for list responses.
 *
 */
const SUCCESS_STATUS = 200;

/**
 * Identifies the workspace-access failure status.
 *
 * @remarks
 * It matches the shared API error catalog.
 *
 */
const WORKSPACE_ACCESS_STATUS = 403;

/**
 * Empty but valid collection used to test response handling.
 *
 * @remarks
 * Summary counts represent the workspace-wide collection.
 *
 */
const EMPTY_COLLECTION = {
  items: [],
  page: 1,
  pageSize: 25,
  totalItems: 0,
  totalPages: 0,
  summary: {
    total: 0,
    inProgress: 0,
    completed: 0,
    draft: 0,
  },
};

/**
 * Stores request values captured by an MSW handler.
 *
 * @remarks
 * Tests inspect the actual URL and workspace header sent by the adapter.
 *
 */
interface CapturedListRequest {
  /**
   * Full URL received by the handler.
   *
   * @remarks
   * Query parameters are inspected after the request completes.
   *
   */
  url: URL | null;

  /**
   * Workspace identifier received by the handler.
   *
   * @remarks
   * Null indicates that the adapter omitted the required scope.
   *
   */
  workspaceId: string | null;
}

/**
 * Mock Service Worker server used by HTTP adapter tests.
 *
 * @remarks
 * Each test installs a route matching the canonical collection endpoint.
 *
 */
const server = setupServer();

/**
 * Creates a collection handler that captures request scope and query values.
 *
 * @remarks
 * The returned successful body exercises the adapter's runtime validation.
 *
 * @param capturedRequest - Mutable request details populated by the handler.
 *
 * @returns An MSW GET handler for the canonical collection endpoint.
 *
 */
function createCollectionResponseHandler(capturedRequest: CapturedListRequest) {
  return http.get(ENVELOPE_LIST_ENDPOINT, ({ request }) => {
    capturedRequest.url = new URL(request.url);
    capturedRequest.workspaceId = request.headers.get("X-Workspace-Id");
    return HttpResponse.json(EMPTY_COLLECTION, {
      headers: { ["Content-Type"]: JSON_CONTENT_TYPE },
      status: SUCCESS_STATUS,
    });
  });
}

/**
 * Creates a workspace-access Problem Details handler.
 *
 * @remarks
 * The fixture uses a stable API code and matching HTTP status.
 *
 * @returns An MSW GET handler returning the workspace-access problem.
 *
 */
function createWorkspaceErrorHandler() {
  return http.get(ENVELOPE_LIST_ENDPOINT, () =>
    HttpResponse.json(
      {
        type: "urn:nexsignvault:problem:workspace-access-denied",
        title: "Workspace unavailable",
        status: WORKSPACE_ACCESS_STATUS,
        errorCode: ErrorCodes.WorkspaceAccessDenied,
      },
      {
        headers: { ["Content-Type"]: PROBLEM_CONTENT_TYPE },
        status: WORKSPACE_ACCESS_STATUS,
      },
    ),
  );
}

/**
 * Creates a response with malformed JSON under the expected media type.
 *
 * @remarks
 * The nominal success status verifies JSON parsing at the HTTP boundary.
 *
 * @returns An MSW GET handler returning malformed collection JSON.
 *
 */
function createMalformedBodyHandler() {
  return http.get(
    ENVELOPE_LIST_ENDPOINT,
    () =>
      new HttpResponse("{", {
        headers: { ["Content-Type"]: JSON_CONTENT_TYPE },
        status: SUCCESS_STATUS,
      }),
  );
}

beforeAll(() => {
  server.listen();
});

afterEach(() => {
  server.resetHandlers();
  vi.unstubAllGlobals();
});

/**
 * Waits for a request signal to fire its abort event.
 *
 * @remarks
 * Cancellation tests resolve this promise only from the signal event.
 *
 * @param signal - Request signal to observe.
 *
 * @returns A promise that resolves after abort.
 *
 */
function waitForAbort(signal: AbortSignal): Promise<void> {
  return new Promise<void>((resolve) => {
    signal.addEventListener(
      "abort",
      () => {
        resolve();
      },
      { once: true },
    );
  });
}

/**
 * Creates a fetch mock that rejects with the request's abort reason.
 *
 * @remarks
 * It fails explicitly if the list adapter omits the cancellation signal.
 *
 * @returns Abort-aware fetch implementation for the cancellation test.
 *
 */
function createAbortAwareFetch(): typeof fetch {
  return (input, init) => {
    const requestSignal = init?.signal;
    const isSignalMissing =
      requestSignal === undefined || requestSignal === null;

    if (isSignalMissing) {
      const isStringUrl = typeof input === "string";
      const requestDescription = isStringUrl ? input : "request";
      return Promise.reject(
        new Error(
          `The list adapter did not pass an abort signal for ${requestDescription}.`,
        ),
      );
    }

    return waitForAbort(requestSignal).then(() => {
      const abortReason: unknown = requestSignal.reason;
      const isAbortReasonError = abortReason instanceof Error;

      if (isAbortReasonError) {
        throw abortReason;
      }

      throw new Error("The request was aborted without an Error reason.");
    });
  };
}

afterAll(() => {
  server.close();
});

it("sends workspace scope and normalized server-side query parameters", async () => {
  const capturedRequest: CapturedListRequest = {
    url: null,
    workspaceId: null,
  };
  server.use(createCollectionResponseHandler(capturedRequest));

  const collection = await listEnvelopes(
    {
      page: 2,
      pageSize: 25,
      search: "contract",
      sortBy: "updatedAt",
      sortOrder: "desc",
      status: ["in_progress"],
    },
    new AbortController().signal,
  );
  const requestUrl = capturedRequest.url;

  expect(collection).toEqual(EMPTY_COLLECTION);
  expect(capturedRequest.workspaceId).toBe(getAppConfig().workspaceId);
  expect(requestUrl?.searchParams.get("page")).toBe("2");
  expect(requestUrl?.searchParams.get("pageSize")).toBe("25");
  expect(requestUrl?.searchParams.get("search")).toBe("contract");
  expect(requestUrl?.searchParams.get("status")).toBe("in_progress");
});

it("serializes selected statuses as repeated query parameters", async () => {
  const capturedRequest: CapturedListRequest = {
    url: null,
    workspaceId: null,
  };
  server.use(createCollectionResponseHandler(capturedRequest));

  await listEnvelopes(
    {
      page: 1,
      pageSize: 25,
      sortBy: "updatedAt",
      sortOrder: "desc",
      status: ["completed", "draft"],
    },
    new AbortController().signal,
  );

  expect(capturedRequest.url?.searchParams.getAll("status")).toEqual([
    "completed",
    "draft",
  ]);
});

it("normalizes RFC 9457 failures without exposing response diagnostics", async () => {
  server.use(createWorkspaceErrorHandler());

  const query = listEnvelopes(
    {
      page: 1,
      pageSize: 25,
      sortBy: "updatedAt",
      sortOrder: "desc",
      status: ["all"],
    },
    new AbortController().signal,
  );

  await expect(query).rejects.toMatchObject({
    name: "EnvelopeListQueryError",
    failure: {
      errorCode: ErrorCodes.WorkspaceAccessDenied,
      fieldErrors: [],
    },
  } satisfies Partial<EnvelopeListQueryError>);
});

it("rejects malformed success bodies as invalid API responses", async () => {
  server.use(createMalformedBodyHandler());

  const query = listEnvelopes(
    {
      page: 1,
      pageSize: 25,
      sortBy: "updatedAt",
      sortOrder: "desc",
      status: ["all"],
    },
    new AbortController().signal,
  );

  await expect(query).rejects.toMatchObject({
    failure: {
      errorCode: frontendErrorCodes.invalidApiResponse,
      fieldErrors: [],
    },
  });
});

it("propagates active-query cancellation instead of reporting a timeout", async () => {
  const controller = new AbortController();
  vi.stubGlobal("fetch", createAbortAwareFetch());

  const query = listEnvelopes(
    {
      page: 1,
      pageSize: 25,
      sortBy: "updatedAt",
      sortOrder: "desc",
      status: ["all"],
    },
    controller.signal,
  );
  controller.abort();

  await expect(query).rejects.toMatchObject({ name: "AbortError" });
});
