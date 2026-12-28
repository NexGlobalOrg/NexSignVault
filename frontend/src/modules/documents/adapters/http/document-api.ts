import {
  documentCollectionSchema,
  documentConstraints,
  documentMetadataSchema,
  type ListDocumentsQuery,
} from "@nexsignvault/validation/documents";
import { parseJson } from "@nexsignvault/validation/json";

import { getAppConfig, getDocumentApiUrl } from "@/config/app-config.js";
import {
  DocumentRequestError,
  type DocumentPort,
} from "@/modules/documents/application/document-port.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";
import {
  getResponseMediaType,
  normalizeApiProblem,
  normalizeApiTransportError,
} from "@/shared/http/api-response.js";

/**
 * Upper bound for an individual document HTTP request.
 *
 * @remarks
 * The timeout is combined with the caller's cancellation signal.
 *
 */
const REQUEST_TIMEOUT_MS = 15_000;

/**
 * Successful statuses defined by the document contract.
 *
 * @remarks
 * Collection and content reads return 200; uploads return 201.
 *
 */
const HTTP_STATUS = { ok: 200, created: 201, noContent: 204 } as const;

/**
 * Creates a contract-failure error without exposing an untrusted response.
 *
 * @remarks
 * Malformed payloads never become successful document results.
 *
 * @returns A normalized invalid-response error.
 *
 */
function invalidResponse(): DocumentRequestError {
  return new DocumentRequestError({
    errorCode: frontendErrorCodes.invalidApiResponse,
    fieldErrors: [],
  });
}

/**
 * Requests a document resource within the configured workspace.
 *
 * @remarks
 * Multipart requests let the browser supply the boundary-bearing content type.
 *
 * @param url - Canonical collection or content URL.
 *
 * @param signal - Caller-owned cancellation signal.
 *
 * @param options - HTTP method and optional multipart form for an upload.
 *
 * @returns The untrusted HTTP response.
 *
 * @throws {DocumentRequestError} For non-cancellation transport failures.
 *
 */
async function request(
  url: string,
  signal: AbortSignal,
  options: RequestInit,
): Promise<Response> {
  const workspaceId = getAppConfig().workspaceId;
  const hasWorkspaceId = workspaceId !== undefined;
  const headers = new Headers(options.headers);
  if (hasWorkspaceId) headers.set("X-Workspace-Id", workspaceId);
  try {
    return await fetch(url, {
      ...options,
      headers,
      signal: AbortSignal.any([
        signal,
        AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      ]),
    });
  } catch (error) {
    const isCancelled = signal.aborted;
    if (isCancelled) {
      throw error;
    }
    throw new DocumentRequestError(normalizeApiTransportError(error));
  }
}

/**
 * Reads a JSON response and normalizes API failures before schema validation.
 *
 * @remarks
 * Malformed data and undocumented media types are rejected.
 *
 * @param response - Untrusted response from the document endpoint.
 *
 * @param signal - Caller cancellation used to preserve abort behavior.
 *
 * @returns Parsed JSON value for successful responses.
 *
 * @throws {DocumentRequestError} For invalid bodies, API problems, or read failures.
 *
 */
async function readJson(
  response: Response,
  signal: AbortSignal,
): Promise<unknown> {
  let text: string;
  try {
    text = await response.text();
  } catch (error) {
    const isCancelled = signal.aborted;
    if (isCancelled) {
      throw error;
    }
    throw new DocumentRequestError(normalizeApiTransportError(error));
  }
  const parsed = parseJson(text);
  const isJsonInvalid = !parsed.success;
  if (isJsonInvalid) {
    throw invalidResponse();
  }
  const mediaType = getResponseMediaType(response);
  const isProblem = !response.ok && mediaType === "application/problem+json";
  if (isProblem) {
    throw new DocumentRequestError(normalizeApiProblem(response, parsed.data));
  }
  const isUnexpectedMediaType = mediaType !== "application/json";
  if (isUnexpectedMediaType) {
    throw invalidResponse();
  }
  return parsed.data;
}

/**
 * Implements workspace document operations through the canonical HTTP API.
 *
 * @remarks
 * Responses are checked before data crosses the application boundary.
 *
 */
export const documentApi: DocumentPort = {
  async list(query: ListDocumentsQuery, signal) {
    const requestUrl = new URL(getDocumentApiUrl());
    requestUrl.searchParams.set("page", String(query.page));
    requestUrl.searchParams.set("pageSize", String(query.pageSize));
    requestUrl.searchParams.set("sortBy", query.sortBy);
    requestUrl.searchParams.set("sortOrder", query.sortOrder);
    requestUrl.searchParams.set("sizeRange", query.sizeRange);
    const search = query.search;
    const hasSearch = search !== undefined;
    if (hasSearch) {
      requestUrl.searchParams.set("search", search);
    }
    const response = await request(requestUrl.toString(), signal, {
      method: "GET",
    });
    const body = await readJson(response, signal);
    const parsed = documentCollectionSchema.safeParse(body);
    const isInvalid = response.status !== HTTP_STATUS.ok || !parsed.success;
    if (isInvalid) {
      throw invalidResponse();
    }
    return parsed.data;
  },

  async upload(file, signal) {
    const body = new FormData();
    body.append("file", file);
    const response = await request(getDocumentApiUrl(), signal, {
      method: "POST",
      body,
    });
    const parsed = documentMetadataSchema.safeParse(
      await readJson(response, signal),
    );
    const isInvalid =
      response.status !== HTTP_STATUS.created || !parsed.success;
    if (isInvalid) {
      throw invalidResponse();
    }
    return parsed.data;
  },

  async rename(documentId, name, signal) {
    const url = `${getDocumentApiUrl()}/${encodeURIComponent(documentId)}`;
    const response = await request(url, signal, {
      method: "PATCH",
      headers: { ["Content-Type"]: "application/json" },
      body: JSON.stringify({ name }),
    });
    const parsed = documentMetadataSchema.safeParse(
      await readJson(response, signal),
    );
    const isInvalid =
      response.status !== HTTP_STATUS.ok ||
      !parsed.success ||
      parsed.data.id !== documentId ||
      parsed.data.name !== name;
    if (isInvalid) {
      throw invalidResponse();
    }
    return parsed.data;
  },

  async duplicate(documentId, signal) {
    const url = `${getDocumentApiUrl()}/${encodeURIComponent(documentId)}/copies`;
    const response = await request(url, signal, { method: "POST" });
    const parsed = documentMetadataSchema.safeParse(
      await readJson(response, signal),
    );
    const isInvalid =
      response.status !== HTTP_STATUS.created ||
      !parsed.success ||
      parsed.data.id === documentId;
    if (isInvalid) throw invalidResponse();
    return parsed.data;
  },

  async remove(documentId, signal) {
    const url = `${getDocumentApiUrl()}/${encodeURIComponent(documentId)}`;
    const response = await request(url, signal, { method: "DELETE" });
    const isError = !response.ok;
    if (isError) {
      await readJson(response, signal);
      throw invalidResponse();
    }
    const isInvalid = response.status !== HTTP_STATUS.noContent;
    if (isInvalid) {
      throw invalidResponse();
    }
  },

  async download(documentId, signal) {
    const collectionUrl = getDocumentApiUrl();
    const url = `${collectionUrl}/${encodeURIComponent(documentId)}/content`;
    const response = await request(url, signal, { method: "GET" });
    const isError = !response.ok;
    if (isError) {
      await readJson(response, signal);
      throw invalidResponse();
    }
    const isInvalid =
      response.status !== HTTP_STATUS.ok ||
      getResponseMediaType(response) !== documentConstraints.contentType;
    if (isInvalid) {
      throw invalidResponse();
    }
    try {
      return await response.blob();
    } catch (error) {
      const isCancelled = signal.aborted;
      if (isCancelled) {
        throw error;
      }
      throw new DocumentRequestError(normalizeApiTransportError(error));
    }
  },
};
