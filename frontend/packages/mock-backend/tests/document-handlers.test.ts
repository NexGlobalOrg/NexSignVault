import { Blob as NodeBlob } from "node:buffer";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Contact } from "@nexsignvault/validation/contacts";
import type { Template } from "@nexsignvault/validation/templates";

import { createContactHandlers } from "@/contacts/adapters/http/contact-handlers.js";
import { createContactController } from "@/contacts/application/contact-controller.js";
import { createDocumentHandlers } from "@/documents/adapters/http/document-handlers.js";
import type { createDocumentController } from "@/documents/application/controllers/document-controller.js";
import { createTemplateHandlers } from "@/templates/adapters/http/template-handlers.js";
import { createTemplateController } from "@/templates/application/template-controller.js";
import { createWorkspaceResourceStore } from "@/testing/workspace-resource-store.js";

/**
 * Request values supplied by the mock HTTP adapter to its route callbacks.
 *
 * @remarks
 * Only the request and decoded path parameters are used by these handlers.
 *
 */
interface HandlerInput {
  /**
   * Request whose workspace header and multipart body are read.
   *
   * @remarks
   * Each callback receives the original request.
   *
   */
  readonly request: Request;
  /**
   * Decoded path parameters supplied by the transport.
   *
   * @remarks
   * The download route extracts the document identifier.
   *
   */
  readonly params: Readonly<
    Record<string, string | readonly string[] | undefined>
  >;
}

/**
 * Callback registered for one document route.
 *
 * @remarks
 * The transport invokes it independently for each matching request.
 *
 * @param input - Isolated request and route parameters.
 *
 * @returns The serialized HTTP response.
 *
 */
type Handler = (input: HandlerInput) => Promise<Response>;

/**
 * Captured route registrations for invoking transport callbacks directly.
 *
 * @remarks
 * Hoisting permits the MSW module mock to reuse these spies.
 *
 */
const routes = vi.hoisted(() => ({
  get: vi.fn((_path: string, handler: Handler) => handler),
  post: vi.fn((_path: string, handler: Handler) => handler),
  patch: vi.fn((_path: string, handler: Handler) => handler),
  delete: vi.fn((_path: string, handler: Handler) => handler),
}));

vi.mock("msw", async (importOriginal) => {
  const actual = await importOriginal<typeof import("msw")>();
  return {
    ...actual,
    http: {
      get: routes.get,
      post: routes.post,
      patch: routes.patch,
      delete: routes.delete,
    },
  };
});

/**
 * Workspace header value used in each isolated route invocation.
 *
 * @remarks
 * Assertions check that the value reaches the controller unchanged.
 *
 */
const WORKSPACE = "workspace-a";
/**
 * Individual document URL shared by the PATCH and DELETE handler cases.
 *
 * @remarks
 * The opaque path identifier is replaced by each route's decoded parameter.
 *
 */
const DOCUMENT_RESOURCE_URL = "http://localhost/api/v1/documents/id";
/**
 * Stable problem code returned for an absent workspace document.
 *
 * @remarks
 * The same error shape is used by download and deletion route tests.
 *
 */
const DOCUMENT_NOT_FOUND_CODE = "DOCUMENT_NOT_FOUND";

/**
 * Stable resource timestamp used by the contact and template handler checks.
 *
 * @remarks Both controllers receive the same deterministic clock.
 *
 */
const RESOURCE_TIMESTAMP = "2026-12-24T12:00:00.000Z";

/**
 * Latency policy used by the isolated feature handler callbacks.
 *
 * @remarks The handlers remain deterministic without timers or randomness.
 *
 */
const NO_LATENCY = { enabled: false, minMs: 0, maxMs: 0 };

/**
 * Short file signature used to verify binary response serialization.
 *
 * @remarks
 * This is not intended to represent a complete PDF.
 *
 */
const PDF_BYTES = "%PDF-";

/**
 * Media type of the successful binary response.
 *
 * @remarks
 * The transport must preserve the controller's declared media type.
 *
 */
const PDF_CONTENT_TYPE = "application/pdf";

/**
 * Media type for structured error responses.
 *
 * @remarks
 * Failed controller responses use the Problem Details format.
 *
 */
const PROBLEM_CONTENT_TYPE = "application/problem+json";

/**
 * HTTP header carrying the serialized response media type.
 *
 * @remarks
 * Successful and error responses are checked independently.
 *
 */
const CONTENT_TYPE_HEADER = "content-type";

/**
 * Document path parameter used for controller delegation.
 *
 * @remarks
 * This fixture is not validated by the isolated transport adapter.
 *
 */
const DOCUMENT_ID = "document-id";

/**
 * Diagnostic for a route missing from the registered transport.
 *
 * @remarks
 * This fails the test explicitly before an undefined callback is invoked.
 *
 */
const MISSING_ROUTE = "Missing registered route.";

/**
 * Builds a request with an isolated formData implementation.
 *
 * @remarks
 * The callback avoids network and multipart-parser dependencies in unit tests.
 *
 * @param formData - Resolution or rejection for multipart parsing.
 *
 * @returns A request carrying a workspace header.
 *
 */
function createRequest(formData: () => Promise<FormData>): Request {
  const request = new Request("http://localhost/api/v1/documents", {
    headers: { "X-Workspace-Id": WORKSPACE },
  });
  vi.spyOn(request, "formData").mockImplementation(formData);
  return request;
}

/**
 * Creates a valid workspace-scoped mutation request for resource routes.
 *
 * @remarks Both feature controllers accept a name update payload.
 *
 * @returns A fresh JSON request that has not been consumed by another handler.
 *
 */
function createResourceRequest(): Request {
  return new Request("http://localhost/api/v1/resources/id", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "X-Workspace-Id": WORKSPACE,
    },
    body: JSON.stringify({ name: "Updated" }),
  });
}

beforeEach(() => {
  routes.get.mockClear();
  routes.post.mockClear();
  routes.patch.mockClear();
  routes.delete.mockClear();
  routes.delete.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("document HTTP handlers", () => {
  it("delegates copy creation using the workspace and source identifier", async () => {
    const controller: ReturnType<typeof createDocumentController> = {
      list: vi.fn(),
      upload: vi.fn(),
      download: vi.fn(),
      rename: vi.fn(),
      duplicate: vi.fn().mockResolvedValue({
        status: 201,
        contentType: "application/json",
        body: { name: "copy.pdf" },
      }),
      remove: vi.fn().mockResolvedValue({ status: 204 }),
    };
    createDocumentHandlers(controller, { enabled: false, minMs: 0, maxMs: 0 });
    const duplicate = routes.post.mock.calls[1]?.[1];
    if (!duplicate) throw new Error(MISSING_ROUTE);
    const request = createRequest(async () => new FormData());
    expect(
      await duplicate({ request, params: { documentId: DOCUMENT_ID } }),
    ).toMatchObject({ status: 201 });
    expect(controller.duplicate).toHaveBeenCalledWith(WORKSPACE, DOCUMENT_ID);
    await duplicate({ request, params: { documentId: ["bad"] } });
    expect(controller.duplicate).toHaveBeenCalledWith(WORKSPACE, "");
  });

  it("passes valid and malformed rename bodies to the controller", async () => {
    const newName = "new.pdf";
    const url = DOCUMENT_RESOURCE_URL;
    const controller: ReturnType<typeof createDocumentController> = {
      duplicate: vi.fn(),
      list: vi.fn(),
      upload: vi.fn(),
      download: vi.fn(),
      rename: vi.fn().mockResolvedValue({
        status: 200,
        contentType: "application/json",
        body: { name: newName },
      }),
      remove: vi.fn(),
    };
    createDocumentHandlers(controller, { enabled: false, minMs: 0, maxMs: 0 });
    const rename = routes.patch.mock.calls[0]?.[1];
    if (!rename) throw new Error(MISSING_ROUTE);
    const valid = new Request(url, {
      method: "PATCH",
      headers: { "X-Workspace-Id": WORKSPACE },
      body: JSON.stringify({ name: newName }),
    });
    expect(
      await rename({ request: valid, params: { documentId: DOCUMENT_ID } }),
    ).toMatchObject({ status: 200 });
    expect(controller.rename).toHaveBeenCalledWith(WORKSPACE, DOCUMENT_ID, {
      name: newName,
    });
    const invalid = new Request(url, {
      method: "PATCH",
      body: "{",
    });
    await rename({ request: invalid, params: { documentId: ["bad"] } });
    expect(controller.rename).toHaveBeenCalledWith(null, "", undefined);
  });

  it("serializes successful document deletion without a response body", async () => {
    const controller: ReturnType<typeof createDocumentController> = {
      duplicate: vi.fn(),
      list: vi.fn(),
      upload: vi.fn(),
      download: vi.fn(),
      rename: vi.fn(),
      remove: vi.fn().mockResolvedValue({ status: 204 }),
    };
    createDocumentHandlers(controller, NO_LATENCY);
    const remove = routes.delete.mock.calls[0]?.[1];
    if (!remove) throw new Error(MISSING_ROUTE);
    const request = new Request(DOCUMENT_RESOURCE_URL, {
      method: "DELETE",
      headers: { "X-Workspace-Id": WORKSPACE },
    });

    const response = await remove({
      request,
      params: { documentId: DOCUMENT_ID },
    });

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
    expect(controller.remove).toHaveBeenCalledWith(WORKSPACE, DOCUMENT_ID);
  });

  it("serializes list, upload and original content responses", async () => {
    vi.stubGlobal("Blob", NodeBlob);
    const file = new File([PDF_BYTES], "example.pdf", {
      type: PDF_CONTENT_TYPE,
    });
    const form = new FormData();
    form.append("file", file);
    const controller: ReturnType<typeof createDocumentController> = {
      duplicate: vi.fn(),
      rename: vi.fn(),
      list: vi.fn().mockResolvedValue({
        status: 200,
        contentType: "application/json",
        body: { items: [] },
      }),
      upload: vi.fn().mockResolvedValue({
        status: 201,
        contentType: "application/json",
        body: { name: file.name },
      }),
      download: vi.fn().mockResolvedValue({
        status: 200,
        contentType: PDF_CONTENT_TYPE,
        body: new Blob([PDF_BYTES], { type: PDF_CONTENT_TYPE }),
      }),
      remove: vi.fn(),
    };
    createDocumentHandlers(controller, { enabled: false, minMs: 0, maxMs: 0 });
    const list = routes.get.mock.calls[0]?.[1];
    const download = routes.get.mock.calls[1]?.[1];
    const upload = routes.post.mock.calls[0]?.[1];
    expect(list).toBeDefined();
    expect(download).toBeDefined();
    expect(upload).toBeDefined();
    if (!list || !download || !upload) throw new Error(MISSING_ROUTE);
    const request = createRequest(async () => form);

    const listResponse = await list({ request, params: {} });
    const uploadResponse = await upload({ request, params: {} });
    const downloadResponse = await download({
      request,
      params: { documentId: DOCUMENT_ID },
    });

    expect(await listResponse.json()).toEqual({ items: [] });
    expect(uploadResponse.status).toBe(201);
    expect(controller.upload).toHaveBeenCalledWith(WORKSPACE, file);
    expect(controller.download).toHaveBeenCalledWith(WORKSPACE, DOCUMENT_ID);
    expect(downloadResponse.headers.get(CONTENT_TYPE_HEADER)).toBe(
      PDF_CONTENT_TYPE,
    );
    expect(await downloadResponse.text()).toBe(PDF_BYTES);
  });

  it("rejects malformed or unexpected form fields and passes invalid IDs to the controller", async () => {
    const controller: ReturnType<typeof createDocumentController> = {
      duplicate: vi.fn(),
      rename: vi.fn(),
      list: vi.fn(),
      upload: vi.fn().mockResolvedValue({
        status: 422,
        contentType: PROBLEM_CONTENT_TYPE,
        body: { errorCode: "VALIDATION_FAILED" },
      }),
      download: vi.fn().mockResolvedValue({
        status: 404,
        contentType: PROBLEM_CONTENT_TYPE,
        body: { errorCode: DOCUMENT_NOT_FOUND_CODE },
      }),
      remove: vi.fn().mockResolvedValue({
        status: 404,
        contentType: PROBLEM_CONTENT_TYPE,
        body: { errorCode: DOCUMENT_NOT_FOUND_CODE },
      }),
    };
    createDocumentHandlers(controller, { enabled: false, minMs: 0, maxMs: 0 });
    const upload = routes.post.mock.calls[0]?.[1];
    const download = routes.get.mock.calls[1]?.[1];
    if (!upload || !download) throw new Error(MISSING_ROUTE);
    const unexpected = new FormData();
    unexpected.append("file", "not a file");
    const duplicate = new FormData();
    duplicate.append("file", new File([PDF_BYTES], "one.pdf"));
    duplicate.append("file", new File([PDF_BYTES], "two.pdf"));
    const unexpectedRequest = createRequest(async () => unexpected);
    const requests = [
      unexpectedRequest,
      createRequest(async () => duplicate),
      createRequest(async () => {
        throw new TypeError("Malformed multipart");
      }),
    ];

    for (const request of requests) {
      const response = await upload({ request, params: {} });
      expect(response.status).toBe(422);
      expect(response.headers.get(CONTENT_TYPE_HEADER)).toContain(
        PROBLEM_CONTENT_TYPE,
      );
    }
    expect(controller.upload).toHaveBeenCalledTimes(3);
    expect(controller.upload).toHaveBeenCalledWith(WORKSPACE, null);
    await download({
      request: unexpectedRequest,
      params: { documentId: ["bad"] },
    });
    expect(controller.download).toHaveBeenCalledWith(WORKSPACE, "");

    const unexpectedError = new Error("read failure");
    await expect(
      upload({
        request: createRequest(async () => {
          throw unexpectedError;
        }),
        params: {},
      }),
    ).rejects.toBe(unexpectedError);
  });

  it("normalizes non-string item identifiers for contact and template handlers", async () => {
    const contactController = createContactController(
      createWorkspaceResourceStore<Contact>(RESOURCE_TIMESTAMP),
    );
    createContactHandlers(contactController, NO_LATENCY);
    const contactUpdate = routes.patch.mock.calls[0]?.[1];
    const contactCopy = routes.post.mock.calls[1]?.[1];
    if (!contactUpdate || !contactCopy) throw new Error(MISSING_ROUTE);
    const contactUpdateResponse = await contactUpdate({
      request: createResourceRequest(),
      params: { contactId: ["bad"] },
    });
    expect(contactUpdateResponse.status).toBe(404);
    const contactCopyResponse = await contactCopy({
      request: createResourceRequest(),
      params: { contactId: ["bad"] },
    });
    expect(contactCopyResponse.status).toBe(404);

    routes.patch.mockClear();
    routes.post.mockClear();
    const templateController = createTemplateController(
      createWorkspaceResourceStore<Template>(RESOURCE_TIMESTAMP),
    );
    createTemplateHandlers(templateController, NO_LATENCY);
    const templateUpdate = routes.patch.mock.calls[0]?.[1];
    const templateCopy = routes.post.mock.calls[1]?.[1];
    if (!templateUpdate || !templateCopy) throw new Error(MISSING_ROUTE);
    const templateUpdateResponse = await templateUpdate({
      request: createResourceRequest(),
      params: { templateId: ["bad"] },
    });
    expect(templateUpdateResponse.status).toBe(404);
    const templateCopyResponse = await templateCopy({
      request: createResourceRequest(),
      params: { templateId: ["bad"] },
    });
    expect(templateCopyResponse.status).toBe(404);
  });
});
