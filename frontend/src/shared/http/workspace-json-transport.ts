import { parseJson } from "@nexsignvault/validation/json";

import type { ApiFailure } from "@/shared/errors/api-failure.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";
import {
  getResponseMediaType,
  normalizeApiProblem,
  normalizeApiTransportError,
} from "@/shared/http/api-response.js";

/**
 * Workspace-aware JSON transport operations shared by feature adapters.
 *
 * @remarks
 * Callers provide feature-specific error construction while transport,
 * cancellation, and response normalization remain consistent.
 *
 * @typeParam RequestError - Feature-specific normalized request error.
 *
 */
export interface WorkspaceJsonTransport<RequestError extends Error> {
  /**
   * Sends a request with the current workspace and normalizes transport errors.
   *
   * @remarks Aborted requests retain the platform cancellation error.
   *
   * @param url - Relative endpoint URL.
   *
   * @param signal - Request cancellation signal.
   *
   * @param init - Request method, headers, and optional body.
   *
   * @returns The raw response for feature-specific schema validation.
   *
   */
  readonly request: (
    url: string,
    signal: AbortSignal,
    init: RequestInit,
  ) => Promise<Response>;
  /**
   * Reads JSON or Problem Details and rejects malformed response bodies.
   *
   * @remarks Successful JSON remains unknown until feature schema validation.
   *
   * @param response - Response received from the request.
   *
   * @param signal - Cancellation signal for response-body reading.
   *
   * @returns Untrusted parsed JSON for feature schema validation.
   *
   */
  readonly readJson: (
    response: Response,
    signal: AbortSignal,
  ) => Promise<unknown>;
  /**
   * Creates the feature error used for malformed or incompatible responses.
   *
   * @remarks Raw invalid payloads are never exposed to the presentation layer.
   *
   * @returns A normalized invalid-response error.
   *
   */
  readonly invalid: () => RequestError;
}

/**
 * Dependencies shared by workspace request and response operations.
 *
 * @remarks The workspace getter is evaluated for every request.
 *
 * @typeParam RequestError - Feature-specific normalized request error.
 *
 */
interface WorkspaceTransportDependencies<RequestError extends Error> {
  /**
   * Reads the current workspace for each outgoing request.
   *
   * @remarks The getter allows workspace changes without rebuilding the adapter.
   *
   */
  readonly getWorkspaceId: () => string | undefined;
  /**
   * Wraps normalized failures in the feature-specific error class.
   *
   * @remarks Raw transport diagnostics are not exposed to presentation.
   *
   */
  readonly createRequestError: (failure: ApiFailure) => RequestError;
}

/**
 * Parameters required to send a workspace-scoped HTTP request.
 *
 * @remarks The object keeps request-helper parameters cohesive.
 *
 * @typeParam RequestError - Feature-specific normalized request error.
 *
 */
interface WorkspaceRequestOptions<
  RequestError extends Error,
> extends WorkspaceTransportDependencies<RequestError> {
  /**
   * Relative endpoint URL.
   *
   * @remarks Request construction is owned by the feature adapter.
   *
   */
  readonly url: string;
  /**
   * Request cancellation signal.
   *
   * @remarks Aborted calls retain the native cancellation error.
   *
   */
  readonly signal: AbortSignal;
  /**
   * HTTP method, headers, and optional body.
   *
   * @remarks JSON content type is added for string bodies.
   *
   */
  readonly init: RequestInit;
}

/**
 * Parameters required to parse one workspace API response.
 *
 * @remarks Feature-specific schemas validate the resulting JSON payload.
 *
 * @typeParam RequestError - Feature-specific normalized request error.
 *
 */
interface WorkspaceResponseOptions<
  RequestError extends Error,
> extends WorkspaceTransportDependencies<RequestError> {
  /**
   * HTTP response whose body is parsed.
   *
   * @remarks Feature adapters validate the resulting payload against schemas.
   *
   */
  readonly response: Response;
  /**
   * Cancellation signal for response-body reading.
   *
   * @remarks Aborted reads retain the native cancellation error.
   *
   */
  readonly signal: AbortSignal;
  /**
   * Creates the feature's stable invalid-response error.
   *
   * @remarks Malformed payloads never cross into the presentation layer.
   *
   */
  readonly invalid: () => RequestError;
}

/**
 * Builds a JSON transport that attaches the active workspace to requests.
 *
 * @remarks
 * Feature adapters retain their own error classes while sharing transport
 * behavior and Problem Details normalization.
 *
 * @param getWorkspaceId - Reads the currently configured workspace identifier.
 *
 * @param createRequestError - Wraps normalized failures in the feature error.
 *
 * @returns Workspace-aware request and response operations.
 *
 * @typeParam RequestError - Feature-specific normalized request error.
 *
 */
export function createWorkspaceJsonTransport<RequestError extends Error>(
  getWorkspaceId: () => string | undefined,
  createRequestError: (failure: ApiFailure) => RequestError,
): WorkspaceJsonTransport<RequestError> {
  /**
   * Creates the feature error used for malformed or incompatible responses.
   *
   * @remarks Only the stable invalid-response code crosses this boundary.
   *
   * @returns A normalized invalid-response error.
   *
   */
  const invalid = () =>
    createRequestError({
      errorCode: frontendErrorCodes.invalidApiResponse,
      fieldErrors: [],
    });
  const dependencies = { getWorkspaceId, createRequestError };

  return {
    request: (url, signal, init) =>
      sendWorkspaceRequest({ ...dependencies, url, signal, init }),
    readJson: (response, signal) =>
      readWorkspaceJson({ ...dependencies, response, signal, invalid }),
    invalid,
  };
}

/**
 * Sends one request while preserving workspace scope and abort behavior.
 *
 * @remarks JSON content type is added only when the request body is a string.
 * The workspace header is resolved immediately before `fetch`, so changes to
 * the selected workspace affect subsequent operations.
 *
 * @typeParam RequestError - Feature-specific normalized request error.
 *
 * @param options - Request data and workspace/error dependencies.
 *
 * @returns The response returned by `fetch`.
 *
 */
async function sendWorkspaceRequest<RequestError extends Error>(
  options: WorkspaceRequestOptions<RequestError>,
): Promise<Response> {
  const { url, signal, init, getWorkspaceId, createRequestError } = options;
  const headers = new Headers(init.headers);
  const workspaceId = getWorkspaceId();
  const hasWorkspaceId = workspaceId !== undefined && workspaceId.length > 0;
  if (hasWorkspaceId) headers.set("X-Workspace-Id", workspaceId);
  const containsJsonBody = typeof init.body === "string";
  if (containsJsonBody) headers.set("Content-Type", "application/json");
  try {
    return await fetch(url, { ...init, headers, signal });
  } catch (error) {
    const wasRequestAborted = signal.aborted;
    if (wasRequestAborted) throw error;
    throw createRequestError(normalizeApiTransportError(error));
  }
}

/**
 * Parses a response body and normalizes supported Problem Details responses.
 *
 * @remarks
 * Non-JSON and malformed payloads become invalid-response errors.
 * Problem Details payloads are normalized only when the response status and
 * shared error catalog agree.
 *
 * @typeParam RequestError - Feature-specific normalized request error.
 *
 * @param options - Response and workspace/error dependencies.
 *
 * @returns Parsed JSON awaiting feature-specific schema validation.
 *
 */
async function readWorkspaceJson<RequestError extends Error>(
  options: WorkspaceResponseOptions<RequestError>,
): Promise<unknown> {
  const { response, signal, createRequestError, invalid } = options;
  let text: string;
  try {
    text = await response.text();
  } catch (error) {
    const wasResponseReadAborted = signal.aborted;
    if (wasResponseReadAborted) throw error;
    throw createRequestError(normalizeApiTransportError(error));
  }
  const parsed = parseJson(text);
  const isJsonBodyInvalid = !parsed.success;
  if (isJsonBodyInvalid) throw invalid();
  const mediaType = getResponseMediaType(response);
  const isProblemResponse =
    !response.ok && mediaType === "application/problem+json";
  if (isProblemResponse) {
    throw createRequestError(normalizeApiProblem(response, parsed.data));
  }
  const isJsonResponse = mediaType === "application/json";
  if (!isJsonResponse) throw invalid();
  return parsed.data;
}
