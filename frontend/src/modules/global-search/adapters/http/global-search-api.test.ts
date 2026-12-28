import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";

import { ErrorCodes } from "@nexsignvault/contracts";

import { getAppConfig } from "@/config/app-config.js";
import { searchGlobalEnvelopes } from "@/modules/global-search/adapters/http/global-search-api.js";
import type { GlobalSearchQueryError } from "@/modules/global-search/application/index.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";

/**
 * Local endpoint intercepted by the adapter transport scenarios.
 *
 * @remarks
 * The transport test intercepts the configured local search route.
 *
 */
const GLOBAL_SEARCH_ENDPOINT = "http://localhost:5173/api/v1/search";
/**
 * Media type required for successful JSON search responses.
 *
 * @remarks
 * Successful responses must use the contract's JSON media type.
 *
 */
const JSON_CONTENT_TYPE = "application/json";
/**
 * Media type used by standardized API problem responses.
 *
 * @remarks
 * Error responses use the RFC 9457 media type.
 *
 */
const PROBLEM_CONTENT_TYPE = "application/problem+json";
/**
 * Empty result payload used to isolate adapter error cases.
 *
 * @remarks
 * This response keeps unrelated persistence data out of adapter tests.
 *
 */
const EMPTY_SEARCH_RESPONSE = { items: [], total: 0, hasMore: false };
/**
 * Strict request server used to isolate mocked HTTP scenarios.
 *
 * @remarks
 * The server isolates each mocked HTTP scenario and resets between tests.
 *
 */
const server = setupServer();

/**
 * Waits until a request cancellation signal fires.
 *
 * @remarks
 * The promise lets the adapter test distinguish cancellation from transport errors.
 *
 * @param signal - Request signal to observe.
 *
 * @returns A promise that resolves after cancellation.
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
 * Creates a fetch replacement that rejects only after its signal aborts.
 *
 * @remarks
 * This replacement verifies cancellation propagation at the transport boundary.
 *
 * @returns An abort-aware fetch implementation for cancellation verification.
 *
 */
function createAbortAwareFetch(): typeof fetch {
  return (input, init) => {
    const requestSignal = init?.signal;
    const hasMissingSignal =
      requestSignal === undefined || requestSignal === null;

    if (hasMissingSignal) {
      const isRequestInput = input instanceof Request;
      const requestUrl = isRequestInput ? input.url : String(input);

      return Promise.reject(
        new Error(
          `Global-search request ${requestUrl} omitted its abort signal.`,
        ),
      );
    }

    return waitForAbort(requestSignal).then(() => {
      const abortReason: unknown = requestSignal.reason;
      const hasErrorAbortReason = abortReason instanceof Error;

      if (hasErrorAbortReason) {
        throw abortReason;
      }

      throw new Error("The request was aborted without an Error reason.");
    });
  };
}

beforeAll(() => {
  server.listen();
});

afterEach(() => {
  server.resetHandlers();
  vi.unstubAllGlobals();
});

afterAll(() => {
  server.close();
});

it("sends the query, result limit, workspace header, and validates the response", async () => {
  let requestUrl: URL | undefined;
  let workspaceId: string | null = null;
  server.use(
    http.get(GLOBAL_SEARCH_ENDPOINT, ({ request }) => {
      requestUrl = new URL(request.url);
      workspaceId = request.headers.get("X-Workspace-Id");
      return HttpResponse.json(EMPTY_SEARCH_RESPONSE, {
        headers: { ["Content-Type"]: JSON_CONTENT_TYPE },
        status: 200,
      });
    }),
  );
  const query = await searchGlobalEnvelopes(
    { q: "service", limit: 5 },
    new AbortController().signal,
  );

  expect(query).toEqual(EMPTY_SEARCH_RESPONSE);
  expect(workspaceId).toBe(getAppConfig().workspaceId);
  expect(requestUrl?.searchParams.get("q")).toBe("service");
  expect(requestUrl?.searchParams.get("limit")).toBe("5");
});

it("normalizes workspace-access Problem Details without leaking response text", async () => {
  server.use(
    http.get(GLOBAL_SEARCH_ENDPOINT, () =>
      HttpResponse.json(
        {
          type: "urn:nexsignvault:problem:workspace-access-denied",
          title: "Workspace unavailable",
          status: 403,
          errorCode: ErrorCodes.WorkspaceAccessDenied,
        },
        {
          headers: { ["Content-Type"]: PROBLEM_CONTENT_TYPE },
          status: 403,
        },
      ),
    ),
  );

  await expect(
    searchGlobalEnvelopes(
      { q: "service", limit: 5 },
      new AbortController().signal,
    ),
  ).rejects.toMatchObject({
    name: "GlobalSearchQueryError",
    failure: {
      errorCode: ErrorCodes.WorkspaceAccessDenied,
      fieldErrors: [],
    },
  } satisfies Partial<GlobalSearchQueryError>);
});

it("rejects malformed success bodies as invalid API responses", async () => {
  server.use(
    http.get(
      GLOBAL_SEARCH_ENDPOINT,
      () =>
        new HttpResponse("{", {
          headers: { ["Content-Type"]: JSON_CONTENT_TYPE },
          status: 200,
        }),
    ),
  );

  await expect(
    searchGlobalEnvelopes(
      { q: "service", limit: 5 },
      new AbortController().signal,
    ),
  ).rejects.toMatchObject({
    failure: {
      errorCode: frontendErrorCodes.invalidApiResponse,
      fieldErrors: [],
    },
  });
});

it("propagates active-query cancellation instead of reporting a transport error", async () => {
  const controller = new AbortController();
  vi.stubGlobal("fetch", createAbortAwareFetch());

  const query = searchGlobalEnvelopes(
    { q: "service", limit: 5 },
    controller.signal,
  );
  controller.abort();

  await expect(query).rejects.toMatchObject({ name: "AbortError" });
});
