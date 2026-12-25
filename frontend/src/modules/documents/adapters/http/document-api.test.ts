import { afterEach, expect, it, vi } from "vitest";

import { documentApi } from "@/modules/documents/adapters/http/document-api.js";
import { DocumentRequestError } from "@/modules/documents/application/document-port.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";

/**
 * Stable request configuration used by all isolated adapter cases.
 *
 * @remarks
 * Hoisting lets the module mock and assertions use the same endpoint.
 *
 */
const config = vi.hoisted(() => ({
  workspaceId: "workspace-a",
  documentUrl: "http://localhost/api/v1/documents",
}));

vi.mock("@/config/app-config.js", () => ({
  getAppConfig: () => ({ workspaceId: config.workspaceId }),
  getDocumentApiUrl: () => config.documentUrl,
}));

/**
 * Valid metadata returned by document upload and collection operations.
 *
 * @remarks
 * Its content size matches the short PDF-like test payload.
 *
 */
const metadata = {
  id: "015d87c4-c9bc-48e7-bb5b-1e1dc257b99c",
  name: "example.pdf",
  contentType: "application/pdf",
  size: 5,
  createdAt: "2025-01-08T10:00:00.000Z",
};

/**
 * PDF-like content for binary transport tests.
 *
 * @remarks
 * These bytes exercise transport and do not represent a complete PDF.
 *
 */
const PDF_BYTES = "%PDF-";

/**
 * Header used to select the mock workspace.
 *
 * @remarks
 * Both read and update requests must include this scope.
 *
 */
const WORKSPACE_HEADER = "X-Workspace-Id";
/**
 * Stable API code used by the document-not-found response fixture.
 *
 * @remarks
 * The adapter maps this contract value into a normalized request failure.
 *
 */
const DOCUMENT_NOT_FOUND = "DOCUMENT_NOT_FOUND";
/**
 * RFC 9457 media type used by normalized HTTP problem fixtures.
 *
 * @remarks
 * Success payloads use the separate application/json media type.
 *
 */
const PROBLEM_MEDIA_TYPE = "application/problem+json";

/**
 * Stable normalized query used by isolated document adapter cases.
 *
 * @remarks
 * It covers the default page, size and creation-time sort contract.
 *
 */
const listQuery = {
  page: 1,
  pageSize: 25,
  sizeRange: "",
  sortBy: "createdAt",
  sortOrder: "desc",
} as const;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/**
 * Creates isolated document HTTP responses for transport assertions.
 *
 * @remarks
 * The sequence covers list, upload and binary download operations.
 *
 * @returns A fetch mock preserving the successful response order.
 *
 */
function createDocumentFetchMock() {
  return vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(
      Response.json({
        items: [metadata],
        page: 1,
        pageSize: 25,
        totalItems: 1,
        totalPages: 1,
      }),
    )
    .mockResolvedValueOnce(Response.json(metadata, { status: 201 }))
    .mockResolvedValueOnce(
      new Response(PDF_BYTES, {
        headers: { ["Content-Type"]: metadata.contentType },
      }),
    );
}

it("uses workspace-scoped HTTP operations and preserves returned content", async () => {
  const fetchMock = createDocumentFetchMock();
  vi.stubGlobal("fetch", fetchMock);
  const signal = new AbortController().signal;
  const file = new File([PDF_BYTES], metadata.name, {
    type: metadata.contentType,
  });

  await expect(documentApi.list(listQuery, signal)).resolves.toEqual({
    items: [metadata],
    page: 1,
    pageSize: 25,
    totalItems: 1,
    totalPages: 1,
  });
  await expect(documentApi.upload(file, signal)).resolves.toEqual(metadata);
  const downloaded = await documentApi.download(metadata.id, signal);
  expect(await downloaded.text()).toBe(PDF_BYTES);
  expect(fetchMock).toHaveBeenNthCalledWith(
    1,
    `${config.documentUrl}?page=1&pageSize=25&sortBy=createdAt&sortOrder=desc&sizeRange=`,
    expect.objectContaining({
      method: "GET",
    }),
  );
  expect(
    new Headers(fetchMock.mock.calls[0]?.[1]?.headers).get(WORKSPACE_HEADER),
  ).toBe(config.workspaceId);
  const body = fetchMock.mock.calls[1]?.[1]?.body;
  expect(body).toBeInstanceOf(FormData);
  const isMissingForm = !(body instanceof FormData);
  if (isMissingForm) throw new Error("Missing multipart form.");
  expect(body.get("file")).toBe(file);
  expect(fetchMock).toHaveBeenLastCalledWith(
    `${config.documentUrl}/${metadata.id}/content`,
    expect.objectContaining({ method: "GET" }),
  );
});

it("sends a scoped JSON rename and rejects invalid response metadata", async () => {
  const updated = { ...metadata, name: "new.pdf" };
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(updated))
    .mockResolvedValueOnce(Response.json({ ...updated, id: "invalid" }))
    .mockResolvedValueOnce(
      Response.json({ ...updated, name: "different.pdf" }),
    );
  vi.stubGlobal("fetch", fetchMock);
  const signal = new AbortController().signal;
  await expect(
    documentApi.rename(metadata.id, updated.name, signal),
  ).resolves.toEqual(updated);
  const [url, options] = fetchMock.mock.calls[0] ?? [];
  expect(url).toBe(`${config.documentUrl}/${metadata.id}`);
  expect(options?.method).toBe("PATCH");
  expect(options?.body).toBe(JSON.stringify({ name: updated.name }));
  const headers = new Headers(options?.headers);
  expect(headers.get("Content-Type")).toBe("application/json");
  expect(headers.get(WORKSPACE_HEADER)).toBe(config.workspaceId);
  await expect(
    documentApi.rename(metadata.id, "bad", signal),
  ).rejects.toBeInstanceOf(DocumentRequestError);
  await expect(
    documentApi.rename(metadata.id, updated.name, signal),
  ).rejects.toBeInstanceOf(DocumentRequestError);
});

it("creates a distinct copy and rejects a response reusing the source ID", async () => {
  const copy = { ...metadata, id: "cbd365ef-a0a5-4db4-b09d-b1866f28e4b7" };
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(copy, { status: 201 }))
    .mockResolvedValueOnce(Response.json(metadata, { status: 201 }));
  vi.stubGlobal("fetch", fetchMock);
  const signal = new AbortController().signal;
  await expect(documentApi.duplicate(metadata.id, signal)).resolves.toEqual(
    copy,
  );
  const [url, options] = fetchMock.mock.calls[0] ?? [];
  expect(url).toBe(`${config.documentUrl}/${metadata.id}/copies`);
  expect(options?.method).toBe("POST");
  expect(new Headers(options?.headers).get(WORKSPACE_HEADER)).toBe(
    config.workspaceId,
  );
  await expect(
    documentApi.duplicate(metadata.id, signal),
  ).rejects.toBeInstanceOf(DocumentRequestError);
});

it("removes a scoped document and rejects missing or non-empty success responses", async () => {
  const missingDocument = {
    type: "urn:nexsignvault:problem:document-not-found",
    title: "Document not found",
    status: 404,
    errorCode: DOCUMENT_NOT_FOUND,
  };
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(null, { status: 204 }))
    .mockResolvedValueOnce(
      new Response(JSON.stringify(missingDocument), {
        status: 404,
        headers: { ["Content-Type"]: PROBLEM_MEDIA_TYPE },
      }),
    )
    .mockResolvedValueOnce(Response.json(metadata));
  vi.stubGlobal("fetch", fetchMock);
  const signal = new AbortController().signal;

  await expect(
    documentApi.remove(metadata.id, signal),
  ).resolves.toBeUndefined();
  const [url, options] = fetchMock.mock.calls[0] ?? [];
  expect(url).toBe(`${config.documentUrl}/${metadata.id}`);
  expect(options?.method).toBe("DELETE");
  expect(new Headers(options?.headers).get(WORKSPACE_HEADER)).toBe(
    config.workspaceId,
  );
  await expect(documentApi.remove(metadata.id, signal)).rejects.toMatchObject({
    failure: { errorCode: DOCUMENT_NOT_FOUND },
  });
  await expect(documentApi.remove(metadata.id, signal)).rejects.toBeInstanceOf(
    DocumentRequestError,
  );
});

it("rejects malformed or wrong-media success responses instead of trusting them", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ items: [{ ...metadata, size: -1 }] }),
    )
    .mockResolvedValueOnce(
      new Response(PDF_BYTES, { headers: { ["Content-Type"]: "text/plain" } }),
    );
  vi.stubGlobal("fetch", fetchMock);
  const signal = new AbortController().signal;

  await expect(documentApi.list(listQuery, signal)).rejects.toMatchObject({
    failure: { errorCode: frontendErrorCodes.invalidApiResponse },
  });
  await expect(
    documentApi.download(metadata.id, signal),
  ).rejects.toBeInstanceOf(DocumentRequestError);
});

it("normalizes API problems and transport failures without hiding cancellation", async () => {
  const problem = {
    type: "urn:nexsignvault:problem:workspace-access-denied",
    title: "Workspace unavailable",
    status: 403,
    errorCode: "WORKSPACE_ACCESS_DENIED",
  };
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(JSON.stringify(problem), {
        status: 403,
        headers: { ["Content-Type"]: PROBLEM_MEDIA_TYPE },
      }),
    )
    .mockRejectedValueOnce(new TypeError("network unavailable"))
    .mockRejectedValueOnce(new DOMException("cancelled", "AbortError"));
  vi.stubGlobal("fetch", fetchMock);
  const controller = new AbortController();
  await expect(
    documentApi.list(listQuery, controller.signal),
  ).rejects.toMatchObject({
    failure: { errorCode: "WORKSPACE_ACCESS_DENIED" },
  });
  await expect(
    documentApi.list(listQuery, controller.signal),
  ).rejects.toBeInstanceOf(DocumentRequestError);
  controller.abort();
  await expect(
    documentApi.list(listQuery, controller.signal),
  ).rejects.toMatchObject({
    name: "AbortError",
  });
});
