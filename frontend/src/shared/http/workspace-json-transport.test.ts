import { afterEach, describe, expect, it, vi } from "vitest";

import { ErrorCodes, errorCodeCatalog } from "@nexsignvault/contracts";

import type { ApiFailure } from "@/shared/errors/api-failure.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";
import {
  createWorkspaceJsonTransport,
  type WorkspaceJsonTransport,
} from "@/shared/http/workspace-json-transport.js";

/**
 * Test error retaining normalized failure data for assertions.
 *
 * @remarks This mirrors the feature adapters' inspectable error classes.
 *
 */
interface TransportTestError extends Error {
  /**
   * Normalized failure from the shared API boundary.
   *
   * @remarks Tests assert stable error codes instead of raw payloads.
   *
   */
  readonly failure: ApiFailure;
}

/**
 * Workspace identifier used for scoped request assertions.
 *
 * @remarks The fixture models the configured demo workspace.
 *
 */
const testWorkspaceId = "demo-workspace";
/**
 * Header carrying the workspace scope to mock and production APIs.
 *
 * @remarks It is present only when a configured workspace is available.
 *
 */
const workspaceHeaderName = "X-Workspace-Id";
/**
 * HTTP method used by read-only collection requests.
 *
 * @remarks GET requests have no JSON body.
 *
 */
const getMethod = "GET";

/**
 * Endpoint used to inspect workspace request headers.
 *
 * @remarks A relative path exercises the adapter's normal request shape.
 *
 */
const apiEndpoint = "/api/v1/items";
/**
 * Empty JSON body used for request and parsing fixtures.
 *
 * @remarks The same valid payload covers POST and body-reader behavior.
 *
 */
const emptyJsonBody = "{}";
/**
 * Header name required to identify a JSON response.
 *
 * @remarks Constructing Headers avoids object-literal naming exceptions.
 *
 */
const contentTypeHeader = "Content-Type";
/**
 * JSON response media type accepted by the shared transport.
 *
 * @remarks Character-set parameters are stripped before comparison.
 *
 */
const jsonContentType = "application/json";
/**
 * Problem Details media type used for normalized API failures.
 *
 * @remarks Error responses require this exact media type.
 *
 */
const problemContentType = "application/problem+json";

/**
 * Creates a transport whose failures remain inspectable in unit assertions.
 *
 * @remarks The workspace callback may be overridden to verify unscoped calls.
 *
 * @param getWorkspaceId - Supplies the workspace identifier for each request.
 *
 * @returns A transport with errors that retain normalized API failures.
 *
 */
function createTestTransport(
  getWorkspaceId: () => string | undefined = () => testWorkspaceId,
): WorkspaceJsonTransport<TransportTestError> {
  return createWorkspaceJsonTransport(getWorkspaceId, (failure) =>
    Object.assign(new Error(failure.errorCode), { failure }),
  );
}

/**
 * Verifies workspace and JSON request headers and signal forwarding.
 *
 * @remarks String request bodies receive the JSON content type.
 *
 * @returns Resolves after request headers and signal forwarding are asserted.
 *
 */
async function testRequestHeaders(): Promise<void> {
  const response = new Response(emptyJsonBody);
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);
  const controller = new AbortController();
  const transport = createTestTransport();
  await transport.request(apiEndpoint, controller.signal, {
    method: "POST",
    body: emptyJsonBody,
  });
  const requestInit = fetchMock.mock.calls[0]?.[1];
  const headers = new Headers(requestInit?.headers);
  expect(headers.get(workspaceHeaderName)).toBe(testWorkspaceId);
  expect(headers.get(contentTypeHeader)).toBe(jsonContentType);
  expect(requestInit?.signal).toBe(controller.signal);
}

/**
 * Verifies requests without configured scope or JSON bodies remain unadorned.
 *
 * @remarks GET requests do not receive a content type by default.
 *
 * @returns Resolves after optional request headers are checked.
 *
 */
async function testUnscopedRequestHeaders(): Promise<void> {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response());
  vi.stubGlobal("fetch", fetchMock);
  const transport = createTestTransport(() => undefined);
  await transport.request(apiEndpoint, new AbortController().signal, {
    method: getMethod,
  });
  const requestInit = fetchMock.mock.calls[0]?.[1];
  const headers = new Headers(requestInit?.headers);
  expect(headers.has(workspaceHeaderName)).toBe(false);
  expect(headers.has(contentTypeHeader)).toBe(false);
}

/**
 * Verifies transport failures are normalized without replacing abort errors.
 *
 * @remarks Network failures and cancellation have distinct contracts.
 *
 * @returns Resolves after network and abort behavior are asserted.
 *
 */
async function testRequestFailures(): Promise<void> {
  const networkFetch = vi
    .fn<typeof fetch>()
    .mockRejectedValue(new TypeError("network unavailable"));
  vi.stubGlobal("fetch", networkFetch);
  const transport = createTestTransport();
  const activeSignal = new AbortController().signal;
  await expect(
    transport.request(apiEndpoint, activeSignal, { method: getMethod }),
  ).rejects.toMatchObject({
    failure: { errorCode: frontendErrorCodes.networkError },
  });

  const aborted = new DOMException("Request aborted.", "AbortError");
  const controller = new AbortController();
  controller.abort();
  vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockRejectedValue(aborted));
  await expect(
    transport.request(apiEndpoint, controller.signal, { method: getMethod }),
  ).rejects.toBe(aborted);
}

/**
 * Verifies successful JSON parsing and rejection of malformed media.
 *
 * @remarks Feature adapters receive only JSON after this transport check.
 *
 * @returns Resolves after valid and invalid response shapes are checked.
 *
 */
async function testJsonResponseValidation(): Promise<void> {
  const transport = createTestTransport();
  const signal = new AbortController().signal;
  const json = new Response('{"items":[]}', {
    headers: new Headers([
      [contentTypeHeader, `${jsonContentType}; charset=utf-8`],
    ]),
  });
  await expect(transport.readJson(json, signal)).resolves.toEqual({
    items: [],
  });
  const malformed = new Response("{", {
    headers: new Headers([[contentTypeHeader, jsonContentType]]),
  });
  await expect(transport.readJson(malformed, signal)).rejects.toMatchObject({
    failure: { errorCode: frontendErrorCodes.invalidApiResponse },
  });
  const nonJson = new Response("text", {
    headers: new Headers([[contentTypeHeader, "text/plain"]]),
  });
  await expect(transport.readJson(nonJson, signal)).rejects.toMatchObject({
    failure: { errorCode: frontendErrorCodes.invalidApiResponse },
  });
}

/**
 * Verifies valid Problem Details are normalized to their stable contract code.
 *
 * @remarks The body must match the HTTP status and shared error catalog.
 *
 * @returns Resolves after the stable Problem Details code is asserted.
 *
 */
async function testProblemDetails(): Promise<void> {
  const code = ErrorCodes.WorkspaceAccessDenied;
  const definition = errorCodeCatalog[code];
  const typeSuffix = code.toLowerCase().replaceAll("_", "-");
  const problem = {
    type: `urn:nexsignvault:problem:${typeSuffix}`,
    title: definition.title,
    status: definition.httpStatus,
    errorCode: code,
    detail: definition.description,
  };
  const response = new Response(JSON.stringify(problem), {
    status: definition.httpStatus,
    headers: new Headers([[contentTypeHeader, problemContentType]]),
  });
  await expect(
    createTestTransport().readJson(response, new AbortController().signal),
  ).rejects.toMatchObject({ failure: { errorCode: code } });
}

/**
 * Verifies response-body transport failures and cancellation semantics.
 *
 * @remarks A body read failure follows the same normalization as fetch.
 *
 * @returns Resolves after read-error normalization and abort behavior are checked.
 *
 */
async function testResponseReadFailures(): Promise<void> {
  const transport = createTestTransport();
  const response = new Response(emptyJsonBody);
  vi.spyOn(response, "text").mockRejectedValue(
    new TypeError("response stream failed"),
  );
  await expect(
    transport.readJson(response, new AbortController().signal),
  ).rejects.toMatchObject({
    failure: { errorCode: frontendErrorCodes.networkError },
  });
  const aborted = new DOMException("Read aborted.", "AbortError");
  const controller = new AbortController();
  controller.abort();
  const abortedResponse = new Response(emptyJsonBody);
  vi.spyOn(abortedResponse, "text").mockRejectedValue(aborted);
  await expect(
    transport.readJson(abortedResponse, controller.signal),
  ).rejects.toBe(aborted);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("workspace JSON transport", () => {
  it("adds workspace and JSON headers", testRequestHeaders);
  it("omits unavailable workspace scope", testUnscopedRequestHeaders);
  it("normalizes transport failures", testRequestFailures);
  it("validates response media and JSON", testJsonResponseValidation);
  it("normalizes Problem Details", testProblemDetails);
  it(
    "preserves response read failures and cancellation",
    testResponseReadFailures,
  );
});
