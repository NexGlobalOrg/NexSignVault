import {
  envelopeCollectionSchema,
  type EnvelopeCollection,
  type ListEnvelopesQuery,
} from "@nexsignvault/validation/envelopes";
import { parseJson } from "@nexsignvault/validation/json";
import { createZodValidator } from "@nexsignvault/validation/zod";

import { getAppConfig, getEnvelopeListApiUrl } from "@/config/app-config.js";
import { EnvelopeListQueryError } from "@/modules/envelopes/application/contracts/envelope-list-query-error.js";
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
 * Identifies the documented successful collection status.
 *
 * @remarks
 * Responses with a different status are not accepted as list results.
 *
 */
const OK_STATUS = 200;

/**
 * Adapts the collection schema to the shared runtime validator interface.
 *
 * @remarks
 * HTTP responses are untrusted until this validator accepts them.
 *
 */
const validateEnvelopeCollection = createZodValidator(envelopeCollectionSchema);

/**
 * Serializes normalized list parameters for the collection endpoint.
 *
 * @remarks
 * Query parameters are encoded using the browser URL API.
 *
 * @param query - Search, filtering, sorting, and pagination parameters.
 *
 * @returns A query string accepted by the canonical API operation.
 *
 */
function createEnvelopeListQueryString(query: ListEnvelopesQuery): string {
  const searchParams = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
    sortBy: query.sortBy,
    sortOrder: query.sortOrder,
  });
  for (const status of query.status) {
    searchParams.append("status", status);
  }
  const searchTerm = query.search;
  const hasSearchTerm = searchTerm !== undefined;

  if (hasSearchTerm) {
    searchParams.set("search", searchTerm);
  }

  return searchParams.toString();
}

/**
 * Sends a workspace-scoped GET request to the collection endpoint.
 *
 * @remarks
 * Transport and response-body read failures are normalized consistently.
 *
 * @param query - Normalized filters and pagination parameters.
 *
 * @param signal - Cancellation signal owned by the active query observer.
 *
 * @returns HTTP response metadata and its untrusted body text.
 *
 * @throws {EnvelopeListQueryError} If a non-cancelled transport or body read fails.
 *
 * @throws {DOMException} If the active query cancels the browser request.
 *
 */
async function sendEnvelopeListRequest(
  query: ListEnvelopesQuery,
  signal: AbortSignal,
): Promise<WorkspaceGetResponse> {
  try {
    const requestUrl = new URL(getEnvelopeListApiUrl());
    requestUrl.search = createEnvelopeListQueryString(query);
    return await sendWorkspaceGetRequest(
      requestUrl,
      getAppConfig().workspaceId,
      signal,
    );
  } catch (error) {
    const isQueryCancelled = signal.aborted;

    if (isQueryCancelled) {
      throw error;
    }

    throw new EnvelopeListQueryError(normalizeApiTransportError(error));
  }
}

/**
 * Parses and validates a collection endpoint response.
 *
 * @remarks
 * Non-success responses must be valid Problem Details; success bodies must
 * match both the documented status/media type and the shared collection schema.
 *
 * @param response - HTTP response metadata.
 *
 * @param responseText - Untrusted response body text.
 *
 * @returns The validated server collection.
 *
 * @throws {EnvelopeListQueryError} If the response violates the API contract.
 *
 */
function parseEnvelopeListResponse(
  response: Response,
  responseText: string,
): EnvelopeCollection {
  const jsonResult = parseJson(responseText);
  const isJsonValid = jsonResult.success;

  if (!isJsonValid) {
    throw new EnvelopeListQueryError({
      errorCode: frontendErrorCodes.invalidApiResponse,
      fieldErrors: [],
    });
  }

  const responseBody = jsonResult.data;
  const mediaType = getResponseMediaType(response);
  const isProblemResponse =
    !response.ok && mediaType === "application/problem+json";

  if (isProblemResponse) {
    throw new EnvelopeListQueryError(
      normalizeApiProblem(response, responseBody),
    );
  }

  const isCollectionResponse =
    response.status === OK_STATUS && mediaType === "application/json";

  if (!isCollectionResponse) {
    throw new EnvelopeListQueryError({
      errorCode: frontendErrorCodes.invalidApiResponse,
      fieldErrors: [],
    });
  }

  const collectionResult = validateEnvelopeCollection.validate(responseBody);
  const isCollectionValid = collectionResult.success;

  if (!isCollectionValid) {
    throw new EnvelopeListQueryError({
      errorCode: frontendErrorCodes.invalidApiResponse,
      fieldErrors: [],
    });
  }

  return collectionResult.data;
}

/**
 * Queries and validates the workspace envelope collection.
 *
 * @remarks
 * Workspace scope is explicit in the request header. Server state is never
 * replaced with local fixture data when transport or validation fails.
 *
 * @param query - Normalized server-side list query.
 *
 * @param signal - Cancellation signal supplied by the active query observer.
 *
 * @returns The validated collection and workspace-wide summary.
 *
 * @throws {EnvelopeListQueryError} For API, non-cancellation transport, or contract failures.
 *
 * @throws {DOMException} If the active query cancels the browser request.
 *
 * @sideEffects Sends an HTTP GET request to the configured collection endpoint.
 *
 */
export async function listEnvelopes(
  query: ListEnvelopesQuery,
  signal: AbortSignal,
): Promise<EnvelopeCollection> {
  const { response, responseText } = await sendEnvelopeListRequest(
    query,
    signal,
  );

  return parseEnvelopeListResponse(response, responseText);
}
