import { afterEach, expect, it, vi } from "vitest";

import { documentApi } from "@/modules/documents/adapters/http/document-api.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";

/**
 * Stable request configuration used by isolated error-path cases.
 *
 * @remarks
 * Hoisting lets the module mock and assertions share the same endpoint.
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
 * Valid metadata returned by document operations.
 *
 * @remarks
 * Its content size matches the short PDF-like payload.
 *
 */
const metadata = {
  contentType: "application/pdf",
  createdAt: "2025-01-08T10:00:00.000Z",
  id: "015d87c4-c9bc-48e7-bb5b-1e1dc257b99c",
  name: "example.pdf",
  size: 5,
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
 * Standard JSON media type used by response fixtures.
 *
 * @remarks
 * Adapter success handling requires this exact response media type.
 *
 */
const JSON_MEDIA_TYPE = "application/json";
/**
 * Unexpected media type used to verify body validation.
 *
 * @remarks
 * Successful-looking JSON with this type must be rejected.
 *
 */
const TEXT_MEDIA_TYPE = "text/plain";
/**
 * RFC 9457 media type used by normalized problem fixtures.
 *
 * @remarks
 * Failure payloads use this type for normalized error codes.
 *
 */
const PROBLEM_MEDIA_TYPE = "application/problem+json";
/**
 * Stable code used by the document-not-found response fixture.
 *
 * @remarks
 * The adapter maps this contract value into a normalized failure.
 *
 */
const DOCUMENT_NOT_FOUND = "DOCUMENT_NOT_FOUND";
/**
 * Stable search term used to verify query forwarding.
 *
 * @remarks
 * The value must appear in the encoded request URL.
 *
 */
const SEARCH_TERM = "contract";
/**
 * Stable normalized query used by isolated adapter cases.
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
/**
 * Valid collection payload shared by response fixtures.
 *
 * @remarks
 * The shape matches the canonical document collection contract.
 *
 */
const collection = {
  items: [metadata],
  page: 1,
  pageSize: 25,
  totalItems: 1,
  totalPages: 1,
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("forwards search terms and rejects invalid JSON or unexpected media types", async () => {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(collection))
    .mockResolvedValueOnce(
      new Response("{", {
        headers: { ["Content-Type"]: JSON_MEDIA_TYPE },
      }),
    )
    .mockResolvedValueOnce(
      new Response(JSON.stringify(collection), {
        headers: { ["Content-Type"]: TEXT_MEDIA_TYPE },
      }),
    );
  vi.stubGlobal("fetch", fetchMock);
  const signal = new AbortController().signal;

  await expect(
    documentApi.list({ ...listQuery, search: SEARCH_TERM }, signal),
  ).resolves.toEqual(collection);
  expect(fetchMock.mock.calls[0]?.[0]).toContain(`search=${SEARCH_TERM}`);
  await expect(documentApi.list(listQuery, signal)).rejects.toMatchObject({
    failure: { errorCode: frontendErrorCodes.invalidApiResponse },
  });
  await expect(documentApi.list(listQuery, signal)).rejects.toMatchObject({
    failure: { errorCode: frontendErrorCodes.invalidApiResponse },
  });
});

it("rejects upload responses with invalid metadata or status", async () => {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(
      Response.json({ ...metadata, size: -1 }, { status: 201 }),
    )
    .mockResolvedValueOnce(Response.json(metadata));
  vi.stubGlobal("fetch", fetchMock);
  const signal = new AbortController().signal;
  const file = new File([PDF_BYTES], metadata.name, {
    type: metadata.contentType,
  });

  await expect(documentApi.upload(file, signal)).rejects.toMatchObject({
    failure: { errorCode: frontendErrorCodes.invalidApiResponse },
  });
  await expect(documentApi.upload(file, signal)).rejects.toMatchObject({
    failure: { errorCode: frontendErrorCodes.invalidApiResponse },
  });
});

it("normalizes download API problems and rejects non-problem error bodies", async () => {
  const missingDocument = {
    type: "urn:nexsignvault:problem:document-not-found",
    title: "Document not found",
    status: 404,
    errorCode: DOCUMENT_NOT_FOUND,
  };
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(
      new Response(JSON.stringify(missingDocument), {
        status: 404,
        headers: { ["Content-Type"]: PROBLEM_MEDIA_TYPE },
      }),
    )
    .mockResolvedValueOnce(
      Response.json({ title: "Unexpected failure" }, { status: 500 }),
    );
  vi.stubGlobal("fetch", fetchMock);
  const signal = new AbortController().signal;

  await expect(documentApi.download(metadata.id, signal)).rejects.toMatchObject(
    {
      failure: { errorCode: DOCUMENT_NOT_FOUND },
    },
  );
  await expect(documentApi.download(metadata.id, signal)).rejects.toMatchObject(
    {
      failure: { errorCode: frontendErrorCodes.invalidApiResponse },
    },
  );
});
