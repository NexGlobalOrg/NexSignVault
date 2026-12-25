import { parseJson } from "@nexsignvault/validation/json";
import {
  globalSearchResponseSchema,
  type GlobalSearchQuery,
  type GlobalSearchResponse,
} from "@nexsignvault/validation/search";
import { createZodValidator } from "@nexsignvault/validation/zod";

import { getAppConfig, getGlobalSearchApiUrl } from "@/config/app-config.js";
import { GlobalSearchQueryError } from "@/modules/global-search/application/index.js";
import type { GlobalSearchPort } from "@/modules/global-search/application/index.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";
import {
  getResponseMediaType,
  normalizeApiProblem,
  normalizeApiTransportError,
} from "@/shared/http/api-response.js";
import {
  sendWorkspaceGetRequest,
  type WorkspaceGetResponse,
} from "@/shared/http/workspace-get-request.js";

/**
 * HTTP status accepted for a successful global-search response.
 *
 * @remarks
 * Only the canonical successful response status is accepted.
 *
 */
const OK_STATUS = 200;
/**
 * Validator for the canonical global-search response contract.
 *
 * @remarks
 * The schema validates every successful response before callers use it.
 *
 */
const validateGlobalSearchResponse = createZodValidator(
  globalSearchResponseSchema,
);

/**
 * Serializes a normalized query for the search endpoint.
 *
 * @remarks
 * URLSearchParams safely encodes both query text and the bounded result limit.
 *
 * @param query - Validated query text and result limit.
 *
 * @returns URL-encoded q and limit parameters.
 *
 */
function createGlobalSearchQueryString(query: GlobalSearchQuery): string {
  return new URLSearchParams({
    q: query.q,
    limit: String(query.limit),
  }).toString();
}

/**
 * Sends a workspace-scoped, cancellable search request.
 *
 * @remarks
 * Workspace scope is explicit and cancellation is combined with a timeout.
 *
 * @param query - Validated query text and result limit.
 *
 * @param signal - Active observer signal used to cancel obsolete requests.
 *
 * @returns Response metadata and untrusted response text.
 *
 * @throws {GlobalSearchQueryError} For non-cancelled transport or body failures.
 *
 */
async function sendGlobalSearchRequest(
  query: GlobalSearchQuery,
  signal: AbortSignal,
): Promise<WorkspaceGetResponse> {
  try {
    const requestUrl = new URL(getGlobalSearchApiUrl());
    requestUrl.search = createGlobalSearchQueryString(query);
    return await sendWorkspaceGetRequest(
      requestUrl,
      getAppConfig().workspaceId,
      signal,
    );
  } catch (error) {
    const wasCancelledByObserver = signal.aborted;

    if (wasCancelledByObserver) {
      throw error;
    }

    throw new GlobalSearchQueryError(normalizeApiTransportError(error));
  }
}

/**
 * Parses and validates a search response before application use.
 *
 * @remarks
 * Invalid payloads become stable API failures instead of trusted data.
 *
 * @param response - HTTP status and media type.
 *
 * @param responseText - Untrusted response body.
 *
 * @returns A validated global-search response.
 *
 * @throws {GlobalSearchQueryError} If status, media type, JSON, or schema is invalid.
 *
 */
function parseGlobalSearchResponse(
  response: Response,
  responseText: string,
): GlobalSearchResponse {
  const jsonResult = parseJson(responseText);
  const isJsonInvalid = !jsonResult.success;

  if (isJsonInvalid) {
    throw new GlobalSearchQueryError({
      errorCode: frontendErrorCodes.invalidApiResponse,
      fieldErrors: [],
    });
  }

  const mediaType = getResponseMediaType(response);
  const isProblemResponse =
    !response.ok && mediaType === "application/problem+json";

  if (isProblemResponse) {
    throw new GlobalSearchQueryError(
      normalizeApiProblem(response, jsonResult.data),
    );
  }

  const isSearchResponse =
    response.status === OK_STATUS && mediaType === "application/json";

  if (!isSearchResponse) {
    throw new GlobalSearchQueryError({
      errorCode: frontendErrorCodes.invalidApiResponse,
      fieldErrors: [],
    });
  }

  const validationResult = validateGlobalSearchResponse.validate(
    jsonResult.data,
  );
  const isSchemaInvalid = !validationResult.success;

  if (isSchemaInvalid) {
    throw new GlobalSearchQueryError({
      errorCode: frontendErrorCodes.invalidApiResponse,
      fieldErrors: [],
    });
  }

  return validationResult.data;
}

/**
 * Queries and validates workspace-scoped global-search results.
 *
 * @remarks
 * Workspace identity is sent explicitly; the API owns authorization and
 * persistence scope.
 *
 * @param query - Normalized query and bounded result limit.
 *
 * @param signal - Observer cancellation signal for obsolete requests.
 *
 * @returns Validated results for persisted envelopes in the workspace.
 *
 */
export const searchGlobalEnvelopes: GlobalSearchPort["search"] = async (
  query,
  signal,
) => {
  const { response, responseText } = await sendGlobalSearchRequest(
    query,
    signal,
  );

  return parseGlobalSearchResponse(response, responseText);
};
