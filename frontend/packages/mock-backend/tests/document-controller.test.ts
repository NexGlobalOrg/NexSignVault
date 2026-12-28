import { File as NodeFile } from "node:buffer";

import { afterEach, describe, expect, it, vi } from "vitest";

import { ErrorCodes } from "@nexsignvault/contracts";
import { documentConstraints } from "@nexsignvault/validation/documents";

import { createDocumentController } from "@/documents/application/controllers/document-controller.js";
import { DocumentPersistenceError } from "@/documents/application/errors/document-persistence-error.js";
import type { DocumentStore } from "@/documents/application/ports/document-store.js";

/**
 * Workspace used for isolated controller requests.
 *
 * @remarks
 * Other workspace identifiers are tested independently.
 *
 */
const WORKSPACE = "workspace-a";
/**
 * Stable UUID supplied by the controller's injectable identifier source.
 *
 * @remarks
 * This lets assertions distinguish valid and malformed document identifiers.
 *
 */
const DOCUMENT_ID = "015d87c4-c9bc-48e7-bb5b-1e1dc257b99c";
/**
 * Second document identifier used across ordering fixtures.
 *
 * @remarks
 * It provides a stable tie-breaker without repeating UUID literals.
 *
 */
const SECOND_DOCUMENT_ID = "115d87c4-c9bc-48e7-bb5b-1e1dc257b99c";
/**
 * Third document identifier used across ordering fixtures.
 *
 * @remarks
 * It provides a stable newer-record identifier in test collections.
 *
 */
const THIRD_DOCUMENT_ID = "215d87c4-c9bc-48e7-bb5b-1e1dc257b99c";
/**
 * Deterministic creation time used in upload response assertions.
 *
 * @remarks
 * No wall-clock behavior is needed by these isolated controller tests.
 *
 */
const CREATED_AT = "2025-01-08T10:00:00.000Z";
/**
 * Small server-filter fixture name.
 *
 * @remarks
 * It distinguishes the included small range from the large fixture.
 *
 */
const SMALL_AGREEMENT_NAME = "small-agreement.pdf";
/**
 * Large server-filter fixture name.
 *
 * @remarks
 * It distinguishes the excluded large range from the small fixture.
 *
 */
const LARGE_AGREEMENT_NAME = "large-agreement.pdf";
/**
 * Nonmatching document name used by server-filter coverage.
 *
 * @remarks
 * It proves unrelated filenames are excluded from search results.
 *
 */
const OTHER_DOCUMENT_NAME = "other.pdf";
/**
 * Large-size boundary fixture used by server filtering.
 *
 * @remarks
 * This value is one byte above the medium size range.
 *
 */
const LARGE_DOCUMENT_SIZE = 5_242_881;
/**
 * Medium timestamp fixture used by server sorting.
 *
 * @remarks
 * It separates the small and latest creation-time fixtures.
 *
 */
const NEWER_CREATED_AT = "2025-01-09T10:00:00.000Z";
/**
 * Latest timestamp fixture used by server sorting.
 *
 * @remarks
 * It verifies newest-first and deterministic server ordering.
 *
 */
const LATEST_CREATED_AT = "2025-01-10T10:00:00.000Z";
/**
 * Short PDF-like payload used to check unchanged content transport.
 *
 * @remarks
 * This fixture is not a complete PDF parser or security test.
 *
 */
const PDF_BYTES = "%PDF-1.7\n%%EOF";

/**
 * Creates a minimal file accepted by the PDF signature check.
 *
 * @remarks
 * The bytes are test input, not a claim that the file is a complete PDF.
 *
 * @returns A file using the documented PDF media type.
 *
 */
function createPdf(): File {
  return new File([PDF_BYTES], "agreement.pdf", {
    type: documentConstraints.contentType,
  });
}

/**
 * Creates isolated document storage spies for a controller test.
 *
 * @remarks
 * Individual tests configure results without starting HTTP or IndexedDB.
 *
 * @returns An independently replaceable document store.
 *
 */
function createStore(): DocumentStore {
  return {
    save: vi.fn().mockResolvedValue(undefined),
    list: vi.fn().mockResolvedValue([]),
    read: vi.fn().mockResolvedValue(null),
    rename: vi.fn().mockResolvedValue(null),
    remove: vi.fn().mockResolvedValue(false),
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("document controller", () => {
  it("creates a scoped copy only after reading and persisting the source", async () => {
    const store = createStore();
    const content = new Blob([PDF_BYTES], {
      type: documentConstraints.contentType,
    });
    const source = {
      metadata: {
        id: DOCUMENT_ID,
        name: "source.pdf",
        contentType: documentConstraints.contentType,
        size: content.size,
        createdAt: CREATED_AT,
      },
      content,
    };
    const copyId = "cbd365ef-a0a5-4db4-b09d-b1866f28e4b7";
    vi.mocked(store.read).mockResolvedValue(source);
    const controller = createDocumentController(
      store,
      () => copyId,
      () => new Date(CREATED_AT),
    );
    expect(await controller.duplicate(WORKSPACE, DOCUMENT_ID)).toMatchObject({
      status: 201,
      body: { ...source.metadata, id: copyId },
    });
    expect(store.save).toHaveBeenCalledWith(WORKSPACE, {
      metadata: { ...source.metadata, id: copyId },
      content,
    });
    expect(await controller.duplicate(null, DOCUMENT_ID)).toMatchObject({
      status: 403,
    });
    expect(await controller.duplicate(WORKSPACE, "bad")).toMatchObject({
      status: 404,
    });
    vi.mocked(store.read).mockResolvedValueOnce(null);
    expect(await controller.duplicate(WORKSPACE, DOCUMENT_ID)).toMatchObject({
      status: 404,
    });
    vi.mocked(store.read).mockRejectedValueOnce(
      new DocumentPersistenceError("read failure"),
    );
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    expect(await controller.duplicate(WORKSPACE, DOCUMENT_ID)).toMatchObject({
      status: 500,
    });
    vi.mocked(store.save).mockRejectedValueOnce(
      new DocumentPersistenceError("failure"),
    );
    expect(await controller.duplicate(WORKSPACE, DOCUMENT_ID)).toMatchObject({
      status: 500,
    });
    expect(consoleError).toHaveBeenCalled();
  });

  it("validates and renames a scoped document while reporting failures", async () => {
    const store = createStore();
    const updated = {
      id: DOCUMENT_ID,
      name: "new.pdf",
      contentType: documentConstraints.contentType,
      size: 5,
      createdAt: CREATED_AT,
    };
    vi.mocked(store.rename).mockResolvedValue(updated);
    const controller = createDocumentController(store);
    expect(
      await controller.rename(WORKSPACE, DOCUMENT_ID, { name: updated.name }),
    ).toMatchObject({
      status: 200,
      body: updated,
    });
    expect(store.rename).toHaveBeenCalledWith(
      WORKSPACE,
      DOCUMENT_ID,
      updated.name,
    );
    expect(await controller.rename(null, DOCUMENT_ID, {})).toMatchObject({
      status: 403,
    });
    expect(await controller.rename(WORKSPACE, "bad", {})).toMatchObject({
      status: 404,
    });
    expect(
      await controller.rename(WORKSPACE, DOCUMENT_ID, undefined),
    ).toMatchObject({ status: 400 });
    for (const name of ["", "  ", "x".repeat(256)]) {
      expect(
        await controller.rename(WORKSPACE, DOCUMENT_ID, { name }),
      ).toMatchObject({ status: 422 });
    }
    expect(
      await controller.rename(WORKSPACE, DOCUMENT_ID, {
        name: "valid",
        extra: true,
      }),
    ).toMatchObject({ status: 422 });
    vi.mocked(store.rename).mockResolvedValueOnce(null);
    expect(
      await controller.rename(WORKSPACE, DOCUMENT_ID, { name: "valid" }),
    ).toMatchObject({ status: 404 });
    vi.mocked(store.rename).mockRejectedValueOnce(
      new DocumentPersistenceError("failure"),
    );
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    expect(
      await controller.rename(WORKSPACE, DOCUMENT_ID, { name: "valid" }),
    ).toMatchObject({ status: 500 });
    expect(consoleError).toHaveBeenCalled();
  });

  it("deletes only an existing document in the selected workspace", async () => {
    const store = createStore();
    vi.mocked(store.remove).mockResolvedValue(true);
    const controller = createDocumentController(store);

    expect(await controller.remove(WORKSPACE, DOCUMENT_ID)).toEqual({
      status: 204,
    });
    expect(store.remove).toHaveBeenCalledWith(WORKSPACE, DOCUMENT_ID);
    expect(await controller.remove(null, DOCUMENT_ID)).toMatchObject({
      status: 403,
      body: { errorCode: ErrorCodes.WorkspaceAccessDenied },
    });
    expect(await controller.remove(WORKSPACE, "bad")).toMatchObject({
      status: 404,
      body: { errorCode: ErrorCodes.DocumentNotFound },
    });
    vi.mocked(store.remove).mockResolvedValueOnce(false);
    expect(await controller.remove(WORKSPACE, DOCUMENT_ID)).toMatchObject({
      status: 404,
      body: { errorCode: ErrorCodes.DocumentNotFound },
    });
    vi.mocked(store.remove).mockRejectedValueOnce(
      new DocumentPersistenceError("failure"),
    );
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    expect(await controller.remove(WORKSPACE, DOCUMENT_ID)).toMatchObject({
      status: 500,
      body: { errorCode: ErrorCodes.InternalServerError },
    });
    expect(consoleError).toHaveBeenCalled();
  });

  it("persists accepted bytes and returns their generated metadata", async () => {
    vi.stubGlobal("File", NodeFile);
    const store = createStore();
    const controller = createDocumentController(
      store,
      () => DOCUMENT_ID,
      () => new Date(CREATED_AT),
    );
    const file = createPdf();
    const response = await controller.upload(WORKSPACE, file);

    expect(response).toMatchObject({
      status: 201,
      body: {
        id: DOCUMENT_ID,
        name: file.name,
        contentType: documentConstraints.contentType,
        size: file.size,
        createdAt: CREATED_AT,
      },
    });
    expect(store.save).toHaveBeenCalledWith(
      WORKSPACE,
      expect.objectContaining({ content: file }),
    );
  });

  it("lists scoped metadata and returns original document bytes", async () => {
    vi.stubGlobal("File", NodeFile);
    const file = createPdf();
    const store = createStore();
    const record = {
      metadata: {
        id: DOCUMENT_ID,
        name: file.name,
        contentType: documentConstraints.contentType,
        size: file.size,
        createdAt: CREATED_AT,
      },
      content: file,
    };
    vi.mocked(store.list).mockResolvedValue([record]);
    vi.mocked(store.read).mockResolvedValue(record);
    const controller = createDocumentController(store);

    expect(
      await controller.list(WORKSPACE, {
        page: 1,
        pageSize: 25,
        sizeRange: "",
        sortBy: "createdAt",
        sortOrder: "desc",
      }),
    ).toMatchObject({
      status: 200,
      body: { items: [record.metadata] },
    });
    const response = await controller.download(WORKSPACE, DOCUMENT_ID);
    expect(response).toMatchObject({
      status: 200,
      contentType: documentConstraints.contentType,
    });
    expect(response.body).toBe(file);
    expect(await file.text()).toBe(PDF_BYTES);
    expect(store.list).toHaveBeenCalledWith(WORKSPACE);
    expect(store.read).toHaveBeenCalledWith(WORKSPACE, DOCUMENT_ID);
  });

  it("filters, sorts and paginates a workspace collection server-side", async () => {
    const store = createStore();
    const content = new Blob([PDF_BYTES], {
      type: documentConstraints.contentType,
    });
    vi.mocked(store.list).mockResolvedValue([
      {
        metadata: {
          id: DOCUMENT_ID,
          name: SMALL_AGREEMENT_NAME,
          contentType: documentConstraints.contentType,
          size: 100,
          createdAt: CREATED_AT,
        },
        content,
      },
      {
        metadata: {
          id: SECOND_DOCUMENT_ID,
          name: LARGE_AGREEMENT_NAME,
          contentType: documentConstraints.contentType,
          size: LARGE_DOCUMENT_SIZE,
          createdAt: NEWER_CREATED_AT,
        },
        content,
      },
      {
        metadata: {
          id: THIRD_DOCUMENT_ID,
          name: OTHER_DOCUMENT_NAME,
          contentType: documentConstraints.contentType,
          size: 200,
          createdAt: LATEST_CREATED_AT,
        },
        content,
      },
    ]);
    const controller = createDocumentController(store);
    const response = await controller.list(WORKSPACE, {
      search: "agreement",
      sizeRange: "small",
      page: 1,
      pageSize: 10,
      sortBy: "name",
      sortOrder: "asc",
    });
    expect(response).toMatchObject({
      status: 200,
      body: {
        items: [{ name: SMALL_AGREEMENT_NAME }],
        page: 1,
        pageSize: 10,
        totalItems: 1,
        totalPages: 1,
      },
    });
  });

  it("orders documents newest first and uses IDs to break timestamp ties", async () => {
    const store = createStore();
    const content = new Blob([PDF_BYTES], {
      type: documentConstraints.contentType,
    });
    const first = {
      metadata: {
        id: DOCUMENT_ID,
        name: "first.pdf",
        contentType: documentConstraints.contentType,
        size: content.size,
        createdAt: CREATED_AT,
      },
      content,
    };
    const second = {
      ...first,
      metadata: {
        ...first.metadata,
        id: SECOND_DOCUMENT_ID,
      },
    };
    const newer = {
      ...first,
      metadata: {
        ...first.metadata,
        id: THIRD_DOCUMENT_ID,
        createdAt: NEWER_CREATED_AT,
      },
    };
    vi.mocked(store.list).mockResolvedValue([second, first, newer]);

    expect(
      await createDocumentController(store).list(WORKSPACE, {
        page: 1,
        pageSize: 25,
        sizeRange: "",
        sortBy: "createdAt",
        sortOrder: "desc",
      }),
    ).toMatchObject({
      status: 200,
      body: { items: [newer.metadata, first.metadata, second.metadata] },
    });
  });

  it("rejects malformed, oversized and unsupported files before persistence", async () => {
    vi.stubGlobal("File", NodeFile);
    const store = createStore();
    const controller = createDocumentController(store);
    const invalidFiles = [
      null,
      new File(["not pdf"], "file.pdf", {
        type: documentConstraints.contentType,
      }),
      new File(["%PDF-"], "file.txt", { type: "text/plain" }),
      new File(["%PDF-"], "", { type: documentConstraints.contentType }),
      new File(
        [new Uint8Array(documentConstraints.maximumSize + 1)],
        "large.pdf",
        {
          type: documentConstraints.contentType,
        },
      ),
    ];
    for (const file of invalidFiles) {
      expect(await controller.upload(WORKSPACE, file)).toMatchObject({
        status: 422,
        body: { errorCode: ErrorCodes.ValidationFailed },
      });
    }
    expect(store.save).not.toHaveBeenCalled();
  });

  it("rejects missing workspace and does not expose missing document content", async () => {
    const store = createStore();
    const controller = createDocumentController(store);
    expect(
      await controller.list(null, {
        page: 1,
        pageSize: 25,
        sizeRange: "",
        sortBy: "createdAt",
        sortOrder: "desc",
      }),
    ).toMatchObject({
      status: 403,
      body: { errorCode: ErrorCodes.WorkspaceAccessDenied },
    });
    expect(await controller.upload(null, null)).toMatchObject({ status: 403 });
    expect(await controller.download(null, DOCUMENT_ID)).toMatchObject({
      status: 403,
    });
    expect(await controller.download(WORKSPACE, "invalid")).toMatchObject({
      status: 404,
      body: { errorCode: ErrorCodes.DocumentNotFound },
    });
    expect(await controller.download(WORKSPACE, DOCUMENT_ID)).toMatchObject({
      status: 404,
      body: { errorCode: ErrorCodes.DocumentNotFound },
    });
    expect(store.read).toHaveBeenCalledWith(WORKSPACE, DOCUMENT_ID);
    expect(store.list).not.toHaveBeenCalled();
  });

  it("surfaces storage failures and propagates unexpected errors", async () => {
    const store = createStore();
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(store.list).mockRejectedValueOnce(
      new DocumentPersistenceError("quota"),
    );
    const controller = createDocumentController(store);
    expect(
      await controller.list(WORKSPACE, {
        page: 1,
        pageSize: 25,
        sizeRange: "",
        sortBy: "createdAt",
        sortOrder: "desc",
      }),
    ).toMatchObject({
      status: 500,
      body: { errorCode: ErrorCodes.InternalServerError },
    });
    expect(log).toHaveBeenCalledOnce();
    const unexpected = new Error("unexpected");
    vi.mocked(store.list).mockRejectedValueOnce(unexpected);
    await expect(
      controller.list(WORKSPACE, {
        page: 1,
        pageSize: 25,
        sizeRange: "",
        sortBy: "createdAt",
        sortOrder: "desc",
      }),
    ).rejects.toBe(unexpected);
  });
});
