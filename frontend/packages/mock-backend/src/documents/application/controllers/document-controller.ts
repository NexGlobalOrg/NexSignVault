import { ErrorCodes } from "@nexsignvault/contracts";
import {
  documentCollectionSchema,
  documentConstraints,
  documentMetadataSchema,
  listDocumentsQuerySchema,
  renameDocumentSchema,
  type DocumentCollection,
  type DocumentMetadata,
} from "@nexsignvault/validation/documents";
import { workspaceIdSchema } from "@nexsignvault/validation/workspace";

import { DocumentPersistenceError } from "@/documents/application/errors/document-persistence-error.js";
import type { DocumentStore } from "@/documents/application/ports/document-store.js";
import { createDocumentUseCases } from "@/documents/application/use-cases/document-use-cases.js";
import {
  createProblemResponse,
  type EnvelopeControllerResponse,
} from "@/envelopes/application/controllers/controller-response.js";

/**
 * PDF signature required at the beginning of accepted document content.
 *
 * @remarks
 * This check is not a full PDF validity or security inspection.
 *
 */
const pdfHeader = "%PDF-";

/**
 * Empty success status required by the canonical document deletion contract.
 *
 * @remarks
 * A 204 response has no content type or body.
 *
 */
const noContentStatus = 204;

/**
 * A successful document API result or an existing Problem Details response.
 *
 * @remarks
 * Binary responses carry the original content separately from JSON results.
 *
 */
export type DocumentControllerResponse =
  | EnvelopeControllerResponse
  | {
      /**
       * Successful document removal status.
       *
       * @remarks
       * The canonical contract defines a response without a body.
       *
       */
      readonly status: typeof noContentStatus;
      /**
       * No media type is sent for an empty response.
       *
       * @remarks
       * Consumers must not parse a JSON body for this result.
       *
       */
      readonly contentType?: never;
      /**
       * No response body is sent after deletion.
       *
       * @remarks
       * The status itself confirms the operation.
       *
       */
      readonly body?: never;
    }
  | {
      /**
       * Successful download status.
       *
       * @remarks
       * File downloads use the documented 200 response.
       *
       */
      readonly status: number;
      /**
       * PDF media type for the binary response.
       *
       * @remarks
       * It matches the content operation in the canonical contract.
       *
       */
      readonly contentType: "application/pdf";
      /**
       * Original bytes returned without a generated substitute.
       *
       * @remarks
       * The transport writes this Blob as the response body.
       *
       */
      readonly body: Blob;
    };

/**
 * Converts a document persistence failure to a stable API problem.
 *
 * @remarks
 * Unexpected programming errors remain visible to the caller.
 *
 * @param error - Error thrown by document storage.
 *
 * @returns A server-error response for a known persistence failure.
 *
 * @throws {Error} When the error is not a known persistence failure.
 *
 */
function handlePersistenceFailure(error: unknown): EnvelopeControllerResponse {
  const isPersistenceFailure = error instanceof DocumentPersistenceError;
  if (!isPersistenceFailure) {
    throw error;
  }
  console.error("Mock document persistence failed.", { errorName: error.name });
  return createProblemResponse(ErrorCodes.InternalServerError);
}

/**
 * Checks filename, MIME type, size and leading PDF signature.
 *
 * @remarks
 * The header check is only an inexpensive format constraint.
 *
 * @param file - Multipart file submitted by the caller.
 *
 * @returns Whether this file meets the initial upload constraints.
 *
 */
async function isValidPdf(file: File): Promise<boolean> {
  const hasValidMetadata =
    file.name.length > 0 &&
    file.name.length <= documentConstraints.maximumNameLength &&
    file.type === documentConstraints.contentType &&
    file.size >= documentConstraints.minimumSize &&
    file.size <= documentConstraints.maximumSize;
  if (!hasValidMetadata) {
    return false;
  }
  return (
    (await file.slice(0, documentConstraints.minimumSize).text()) === pdfHeader
  );
}

/**
 * Validates workspace scope and document identity before scoped operations.
 *
 * @remarks
 * Malformed and absent IDs share a not-found response to avoid leaking records.
 *
 * @param workspaceId - Untrusted workspace header.
 *
 * @param documentId - Untrusted document path identifier.
 *
 * @returns Validated identifiers or a stable Problem Details response.
 *
 */
function validateWorkspaceDocument(
  workspaceId: string | null,
  documentId: string,
) {
  const workspace = workspaceIdSchema.safeParse(workspaceId);
  const hasValidWorkspace = workspace.success;
  if (!hasValidWorkspace) {
    return createProblemResponse(ErrorCodes.WorkspaceAccessDenied);
  }
  const hasValidId =
    documentMetadataSchema.shape.id.safeParse(documentId).success;
  if (!hasValidId) {
    return createProblemResponse(ErrorCodes.DocumentNotFound);
  }
  return { workspaceId: workspace.data, documentId };
}

/**
 * Binds document-content retrieval to its application operations.
 *
 * @remarks
 * Workspace identity and document identifiers are checked before storage.
 *
 * @param operations - Workspace-scoped document operations.
 *
 * @returns A controller method that returns original PDF content or an error.
 *
 */
function createDownloadHandler(
  operations: ReturnType<typeof createDocumentUseCases>,
) {
  /**
   * Retrieves the original PDF for a scoped document identifier.
   *
   * @remarks
   * Missing and malformed identifiers use the same not-found response.
   *
   * @param workspaceId - Untrusted workspace header.
   *
   * @param documentId - Identifier supplied in the request path.
   *
   * @returns Original PDF bytes or stable Problem Details.
   *
   */
  return async function download(
    workspaceId: string | null,
    documentId: string,
  ): Promise<DocumentControllerResponse> {
    const scope = validateWorkspaceDocument(workspaceId, documentId);
    const hasValidScope = "workspaceId" in scope;
    if (!hasValidScope) return scope;
    try {
      const document = await operations.read(
        scope.workspaceId,
        scope.documentId,
      );
      const isMissing = document === null;
      if (isMissing) {
        return createProblemResponse(ErrorCodes.DocumentNotFound);
      }
      return {
        status: 200,
        contentType: "application/pdf",
        body: document.content,
      };
    } catch (error) {
      return handlePersistenceFailure(error);
    }
  };
}

/**
 * Creates framework-independent document operations for the HTTP adapter.
 *
 * @remarks
 * Request validation precedes all persistence operations.
 *
 * @param store - Workspace-scoped persistence port.
 *
 * @param createId - Optional deterministic identifier source.
 *
 * @param clock - Optional deterministic timestamp source.
 *
 * @returns Controller methods for upload, listing and content retrieval.
 *
 */
export function createDocumentController(
  store: DocumentStore,
  createId?: () => string,
  clock?: () => Date,
) {
  const operations = createDocumentUseCases(store, createId, clock);
  return {
    download: createDownloadHandler(operations),
    list: createListHandler(operations),
    upload: createUploadHandler(operations),
    rename: createRenameHandler(operations),
    duplicate: createDuplicateHandler(operations),
    remove: createRemoveHandler(operations),
  };
}

/**
 * Binds workspace document listing to validated collection operations.
 *
 * @remarks
 * The controller validates both scope and returned metadata.
 *
 * @param operations - Workspace-scoped document operations.
 *
 * @returns A handler for collection requests.
 *
 */
function createListHandler(
  operations: ReturnType<typeof createDocumentUseCases>,
) {
  /**
   * Lists document metadata for a validated workspace header.
   *
   * @remarks
   * Each response is validated against the shared collection schema.
   *
   * @param workspaceId - Untrusted workspace header.
   *
   * @param input - Raw document list query parameters.
   *
   * @returns A validated collection or stable Problem Details.
   *
   */
  return async function list(
    workspaceId: string | null,
    input: unknown,
  ): Promise<DocumentControllerResponse> {
    const workspace = workspaceIdSchema.safeParse(workspaceId);
    const hasValidWorkspace = workspace.success;
    if (!hasValidWorkspace) {
      return createProblemResponse(ErrorCodes.WorkspaceAccessDenied);
    }
    const query = listDocumentsQuerySchema.safeParse(input);
    const isQueryInvalid = !query.success;
    if (isQueryInvalid) {
      return createProblemResponse(ErrorCodes.ValidationFailed);
    }
    try {
      const body: DocumentCollection = documentCollectionSchema.parse(
        await operations.list(workspace.data, query.data),
      );
      return { status: 200, contentType: "application/json", body };
    } catch (error) {
      return handlePersistenceFailure(error);
    }
  };
}

/**
 * Binds validated multipart upload to workspace document operations.
 *
 * @remarks
 * Invalid files are rejected before calling persistence.
 *
 * @param operations - Workspace-scoped document operations.
 *
 * @returns A handler for one-file upload requests.
 *
 */
function createUploadHandler(
  operations: ReturnType<typeof createDocumentUseCases>,
) {
  /**
   * Validates and stores a PDF submitted through a multipart form.
   *
   * @remarks
   * A valid response is returned only after the storage write commits.
   *
   * @param workspaceId - Untrusted workspace header.
   *
   * @param file - The form's sole file, or null for an invalid form.
   *
   * @returns Created metadata or stable Problem Details.
   *
   */
  return async function upload(
    workspaceId: string | null,
    file: File | null,
  ): Promise<DocumentControllerResponse> {
    const workspace = workspaceIdSchema.safeParse(workspaceId);
    const hasValidWorkspace = workspace.success;
    if (!hasValidWorkspace) {
      return createProblemResponse(ErrorCodes.WorkspaceAccessDenied);
    }
    const isInvalidFile = file === null || !(await isValidPdf(file));
    if (isInvalidFile) {
      return createProblemResponse(ErrorCodes.ValidationFailed);
    }
    try {
      const body: DocumentMetadata = documentMetadataSchema.parse(
        await operations.upload(workspace.data, file.name, file),
      );
      return { status: 201, contentType: "application/json", body };
    } catch (error) {
      return handlePersistenceFailure(error);
    }
  };
}

/**
 * Binds document deletion to a validated workspace and document identifier.
 *
 * @remarks
 * A missing or malformed scoped identifier returns the stable not-found problem.
 *
 * @param operations - Workspace-scoped document operations.
 *
 * @returns A controller method that removes the selected document.
 *
 */
function createRemoveHandler(
  operations: ReturnType<typeof createDocumentUseCases>,
) {
  /**
   * Removes the selected document and its persisted PDF bytes.
   *
   * @remarks
   * Success uses the contract's empty 204 response.
   *
   * @param workspaceId - Untrusted workspace header.
   *
   * @param documentId - Identifier supplied in the request path.
   *
   * @returns Empty success or stable Problem Details.
   *
   */
  return async function remove(
    workspaceId: string | null,
    documentId: string,
  ): Promise<DocumentControllerResponse> {
    const scope = validateWorkspaceDocument(workspaceId, documentId);
    const hasValidScope = "workspaceId" in scope;
    if (!hasValidScope) return scope;
    try {
      const wasRemoved = await operations.remove(
        scope.workspaceId,
        scope.documentId,
      );
      if (!wasRemoved) {
        return createProblemResponse(ErrorCodes.DocumentNotFound);
      }
      return { status: noContentStatus };
    } catch (error) {
      return handlePersistenceFailure(error);
    }
  };
}

/**
 * Binds copy creation to the document application operations.
 *
 * @remarks
 * Missing and malformed identifiers use the same not-found response.
 *
 * @param operations - Workspace-scoped document operations.
 *
 * @returns A handler creating independently persisted document copies.
 *
 */
function createDuplicateHandler(
  operations: ReturnType<typeof createDocumentUseCases>,
) {
  /**
   * Duplicates a source document in its selected workspace.
   *
   * @remarks
   * Metadata is returned only after the new record is committed.
   *
   * @param workspaceId - Untrusted workspace header.
   *
   * @param documentId - Identifier supplied in the request path.
   *
   * @returns Created metadata or stable Problem Details.
   *
   */
  return async function duplicate(
    workspaceId: string | null,
    documentId: string,
  ): Promise<DocumentControllerResponse> {
    const scope = validateWorkspaceDocument(workspaceId, documentId);
    const hasValidScope = "workspaceId" in scope;
    if (!hasValidScope) return scope;
    try {
      const copy = await operations.duplicate(
        scope.workspaceId,
        scope.documentId,
      );
      const isMissing = copy === null;
      if (isMissing) return createProblemResponse(ErrorCodes.DocumentNotFound);
      return {
        status: 201,
        contentType: "application/json",
        body: documentMetadataSchema.parse(copy),
      };
    } catch (error) {
      return handlePersistenceFailure(error);
    }
  };
}

/**
 * Binds name updates to workspace-scoped document operations.
 *
 * @remarks
 * Invalid identifiers use the same response as missing scoped documents.
 *
 * @param operations - Validated document application operations.
 *
 * @returns A handler for parsed JSON requests.
 *
 */
function createRenameHandler(
  operations: ReturnType<typeof createDocumentUseCases>,
) {
  /**
   * Validates and persists one document name.
   *
   * @remarks
   * Undefined body indicates malformed JSON rather than a parsed JSON value.
   *
   * @param workspaceId - Untrusted workspace header.
   *
   * @param documentId - Identifier supplied in the request path.
   *
   * @param body - Parsed JSON value, or undefined for invalid JSON.
   *
   * @returns Committed metadata or stable Problem Details.
   *
   */
  return async function rename(
    workspaceId: string | null,
    documentId: string,
    body: unknown,
  ): Promise<DocumentControllerResponse> {
    const scope = validateWorkspaceDocument(workspaceId, documentId);
    const hasValidScope = "workspaceId" in scope;
    if (!hasValidScope) return scope;
    const isInvalidJson = body === undefined;
    if (isInvalidJson) return createProblemResponse(ErrorCodes.InvalidJson);
    const input = renameDocumentSchema.safeParse(body);
    const hasValidName = input.success;
    if (!hasValidName)
      return createProblemResponse(ErrorCodes.ValidationFailed);
    try {
      const updated = await operations.rename(
        scope.workspaceId,
        scope.documentId,
        input.data.name,
      );
      const isMissing = updated === null;
      if (isMissing) return createProblemResponse(ErrorCodes.DocumentNotFound);
      return {
        status: 200,
        contentType: "application/json",
        body: documentMetadataSchema.parse(updated),
      };
    } catch (error) {
      return handlePersistenceFailure(error);
    }
  };
}
