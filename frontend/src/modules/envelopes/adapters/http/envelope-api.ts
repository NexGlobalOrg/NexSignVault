import type { components } from "@nexsignvault/contracts";
import { envelopeListItemSchema } from "@nexsignvault/validation/envelopes";
import { parseJson } from "@nexsignvault/validation/json";

import { getAppConfig, getEnvelopeApiUrl } from "@/config/app-config.js";
import {
  type CreateEnvelopeRequest,
  type EnvelopeResponse,
} from "@/modules/envelopes/adapters/validation/schemas/envelope-schemas.js";
import { validateEnvelopeResponse } from "@/modules/envelopes/adapters/validation/validators/envelope-validators.js";
import type {
  EnvelopeLifecycleCommand,
  EnvelopeLifecycleResult,
  EnvelopeCreateCommand,
  EnvelopeCreationResult,
} from "@/modules/envelopes/application/index.js";
import type { ApiFailure } from "@/shared/errors/api-failure.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";
import {
  getResponseMediaType,
  normalizeApiProblem,
  normalizeApiTransportError,
} from "@/shared/http/api-response.js";

/**
 * Sets the timeout for envelope creation requests.
 *
 * @remarks
 * The timeout is passed to the browser abort signal.
 *
 */
const ENVELOPE_REQUEST_TIMEOUT_MS = 15_000;

/**
 * Identifies the HTTP status accepted for a created envelope.
 *
 * @remarks
 * Other statuses do not qualify as successful creation responses.
 *
 */
const CREATED_STATUS = 201;

/**
 * Identifies successful lifecycle response status.
 *
 * @remarks
 * Other statuses are normalized as API failures.
 *
 */
const SUCCESS_STATUS = 200;
/**
 * Identifies the JSON media type used by successful API responses.
 *
 * @remarks
 * Create and lifecycle parsing share the same content-type contract.
 *
 */
const JSON_MEDIA_TYPE = "application/json";
/**
 * Identifies RFC 9457 error response media types.
 *
 * @remarks
 * Problem payloads are normalized instead of validated as entity records.
 *
 */
const PROBLEM_MEDIA_TYPE = "application/problem+json";
/**
 * Names the request header used for workspace scoping.
 *
 * @remarks
 * The header is omitted only when configuration has no workspace identifier.
 *
 */
const WORKSPACE_HEADER = "X-Workspace-Id";
/**
 * Names the request header used for JSON bodies.
 *
 * @remarks
 * Lifecycle requests send an empty JSON body by contract.
 *
 */
const CONTENT_TYPE_HEADER = "Content-Type";

/**
 * Represents the OpenAPI create-envelope request.
 *
 * @remarks
 * Used to check alignment with the validated request type.
 *
 */
type OpenApiCreateEnvelopeRequest =
  components["schemas"]["CreateEnvelopeRequest"];

/**
 * Represents the OpenAPI envelope response.
 *
 * @remarks
 * Used to check alignment with the validated response type.
 *
 */
type OpenApiEnvelopeResponse = components["schemas"]["Envelope"];

/**
 * Tests assignability between two types.
 *
 * @remarks
 * Tuple wrapping prevents distribution over union members.
 *
 * @typeParam Left - Source type.
 *
 * @typeParam Right - Target type.
 *
 */
type IsAssignable<Left, Right> = [Left] extends [Right] ? true : false;

/**
 * Requires a true compile-time condition.
 *
 * @remarks
 * A true condition contributes an object type to the result alignment.
 *
 * @typeParam T - Condition required to be true.
 *
 */
type Assert<T extends true> = T extends true ? object : never;

/**
 * Checks schema and OpenAPI types in both directions.
 *
 * @remarks
 * The assertion fails at compile time when request or response types diverge.
 *
 */
type EnvelopeApiContractAlignment = Assert<
  [
    IsAssignable<CreateEnvelopeRequest, OpenApiCreateEnvelopeRequest>,
    IsAssignable<OpenApiCreateEnvelopeRequest, CreateEnvelopeRequest>,
    IsAssignable<EnvelopeResponse, OpenApiEnvelopeResponse>,
    IsAssignable<OpenApiEnvelopeResponse, EnvelopeResponse>,
  ] extends [true, true, true, true]
    ? true
    : false
>;

/**
 * Represents the creation result with compile-time contract alignment.
 *
 * @remarks
 * The intersection enforces schema compatibility without changing runtime data.
 *
 */
type EnvelopeApiResult = EnvelopeCreationResult & EnvelopeApiContractAlignment;

/**
 * Converts a shared normalized API failure to the creation result contract.
 *
 * @remarks
 * The application result remains independent from HTTP response details.
 *
 * @param failure - Stable error code, field issues, and optional trace ID.
 *
 * @returns A failed envelope creation result.
 *
 */
function createFailure(failure: ApiFailure): EnvelopeApiResult {
  return { success: false, error: failure };
}

/**
 * Parses and validates a create-envelope HTTP response.
 *
 * @remarks
 * Only a documented success response or a normalized Problem Details response
 * is returned to the application layer.
 *
 * @param response - HTTP response returned by the configured API.
 *
 * @param responseText - Untrusted response body text.
 *
 * @returns A validated creation result or a normalized API failure.
 *
 */
function parseCreateEnvelopeResponse(
  response: Response,
  responseText: string,
): EnvelopeApiResult {
  const jsonResult = parseJson(responseText);
  const isJsonValid = jsonResult.success;

  if (!isJsonValid) {
    return createFailure({
      errorCode: frontendErrorCodes.invalidApiResponse,
      fieldErrors: [],
    });
  }

  const mediaType = getResponseMediaType(response);
  const isProblemMediaType = mediaType === PROBLEM_MEDIA_TYPE;
  const isProblemResponse = !response.ok && isProblemMediaType;

  if (isProblemResponse) {
    return createFailure(normalizeApiProblem(response, jsonResult.data));
  }

  const isJsonResponse = mediaType === JSON_MEDIA_TYPE;
  const isCreatedResponse =
    response.status === CREATED_STATUS && isJsonResponse;

  if (!isCreatedResponse) {
    return createFailure({
      errorCode: frontendErrorCodes.invalidApiResponse,
      fieldErrors: [],
    });
  }

  const envelopeResult = validateEnvelopeResponse.validate(jsonResult.data);
  const isEnvelopeResponseValid = envelopeResult.success;

  if (!isEnvelopeResponseValid) {
    return createFailure({
      errorCode: frontendErrorCodes.invalidApiResponse,
      fieldErrors: [],
    });
  }

  return {
    success: true,
    data: envelopeResult.data,
  };
}

/**
 * Submits an envelope creation request through the HTTP adapter.
 *
 * @remarks
 * Provider responses are validated and converted into the application-owned
 * creation result contract.
 *
 * @param request - Validated application command to submit.
 *
 * @returns The normalized success or failure result.
 *
 * @sideEffects Sends an HTTP POST request to the configured envelope endpoint.
 *
 */
export async function createEnvelope(
  request: EnvelopeCreateCommand,
): Promise<EnvelopeApiResult> {
  let response: Response;
  let responseText: string;

  try {
    const workspaceId = getAppConfig().workspaceId;
    const hasWorkspaceId = workspaceId !== undefined;
    const workspaceHeader = hasWorkspaceId
      ? { [WORKSPACE_HEADER]: workspaceId }
      : {};
    response = await fetch(getEnvelopeApiUrl(), {
      body: JSON.stringify(request),
      headers: {
        [CONTENT_TYPE_HEADER]: JSON_MEDIA_TYPE,
        ...workspaceHeader,
      },
      method: "POST",
      signal: AbortSignal.timeout(ENVELOPE_REQUEST_TIMEOUT_MS),
    });
    responseText = await response.text();
  } catch (error) {
    return createFailure(normalizeApiTransportError(error));
  }

  return parseCreateEnvelopeResponse(response, responseText);
}

/**
 * Parses one send/cancel lifecycle HTTP response.
 *
 * @remarks
 * Successful bodies must match the canonical envelope record; provider
 * problems are normalized to application-owned stable failures.
 *
 * @param response - HTTP response returned by the lifecycle endpoint.
 *
 * @param responseText - Untrusted response body text.
 *
 * @returns A normalized lifecycle result.
 *
 */
function parseLifecycleResponse(
  response: Response,
  responseText: string,
): EnvelopeLifecycleResult {
  const jsonResult = parseJson(responseText);
  const isJsonInvalid = !jsonResult.success;
  if (isJsonInvalid) {
    return {
      success: false,
      error: {
        errorCode: frontendErrorCodes.invalidApiResponse,
        fieldErrors: [],
      },
    };
  }
  const mediaType = getResponseMediaType(response);
  const isProblemResponse = !response.ok && mediaType === PROBLEM_MEDIA_TYPE;
  if (isProblemResponse) {
    return {
      success: false,
      error: normalizeApiProblem(response, jsonResult.data),
    };
  }
  const isSuccessResponseInvalid =
    response.status !== SUCCESS_STATUS || mediaType !== JSON_MEDIA_TYPE;
  if (isSuccessResponseInvalid) {
    return {
      success: false,
      error: {
        errorCode: frontendErrorCodes.invalidApiResponse,
        fieldErrors: [],
      },
    };
  }
  const envelopeResult = envelopeListItemSchema.safeParse(jsonResult.data);
  const isEnvelopeInvalid = !envelopeResult.success;
  if (isEnvelopeInvalid) {
    return {
      success: false,
      error: {
        errorCode: frontendErrorCodes.invalidApiResponse,
        fieldErrors: [],
      },
    };
  }
  return { success: true, data: envelopeResult.data };
}

/**
 * Sends one draft envelope through the canonical lifecycle endpoint.
 *
 * @remarks
 * The server validates that the envelope is eligible for sending.
 *
 * @param command - Stable envelope identifier targeted by the operation.
 *
 * @returns The updated envelope or a normalized API failure.
 *
 * @sideEffects Sends an HTTP POST request to the send endpoint.
 *
 */
export async function sendEnvelope(
  command: EnvelopeLifecycleCommand,
): Promise<EnvelopeLifecycleResult> {
  return lifecycleRequest(command, "send");
}

/**
 * Cancels one eligible envelope through the canonical lifecycle endpoint.
 *
 * @remarks
 * The server validates that the envelope is in a cancellable state.
 *
 * @param command - Stable envelope identifier targeted by the operation.
 *
 * @returns The updated envelope or a normalized API failure.
 *
 * @sideEffects Sends an HTTP POST request to the cancel endpoint.
 *
 */
export async function cancelEnvelope(
  command: EnvelopeLifecycleCommand,
): Promise<EnvelopeLifecycleResult> {
  return lifecycleRequest(command, "cancel");
}

/**
 * Executes a send or cancel lifecycle request through the configured HTTP API.
 *
 * @remarks
 * Transport failures and response validation errors become stable API failures.
 *
 * @param command - Stable envelope identifier targeted by the transition.
 *
 * @param action - Canonical lifecycle route action.
 *
 * @returns The validated lifecycle result or a transport failure.
 *
 */
async function lifecycleRequest(
  command: EnvelopeLifecycleCommand,
  action: "send" | "cancel",
): Promise<EnvelopeLifecycleResult> {
  let response: Response;
  let responseText: string;
  try {
    const workspaceId = getAppConfig().workspaceId;
    const hasWorkspaceId = workspaceId !== undefined;
    const workspaceHeader = hasWorkspaceId
      ? { [WORKSPACE_HEADER]: workspaceId }
      : {};
    const baseUrl = getEnvelopeApiUrl();
    const url = baseUrl.replace(
      "/api/envelopes",
      `/api/v1/envelopes/${encodeURIComponent(command.envelopeId)}/${action}`,
    );
    response = await fetch(url, {
      headers: {
        [CONTENT_TYPE_HEADER]: JSON_MEDIA_TYPE,
        ...workspaceHeader,
      },
      method: "POST",
      signal: AbortSignal.timeout(ENVELOPE_REQUEST_TIMEOUT_MS),
    });
    responseText = await response.text();
  } catch (error) {
    return {
      success: false,
      error: normalizeApiTransportError(error),
    };
  }
  return parseLifecycleResponse(response, responseText);
}
