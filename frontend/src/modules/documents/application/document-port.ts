import type {
  DocumentCollection,
  DocumentMetadata,
  ListDocumentsQuery,
} from "@nexsignvault/validation/documents";

import type { ApiFailure } from "@/shared/errors/api-failure.js";

/**
 * Normalized failure from a document operation.
 *
 * @remarks
 * Presentation receives stable error codes rather than raw server diagnostics.
 *
 */
export class DocumentRequestError extends Error {
  /**
   * Constructs a failure with validated API or transport details.
   *
   * @remarks
   * The generic message excludes untrusted server response text.
   *
   * @param failure - Safe application-facing failure information.
   *
   */
  constructor(readonly failure: ApiFailure) {
    super("The document request failed.");
    this.name = "DocumentRequestError";
  }
}

/**
 * Workspace document operations supplied by application composition.
 *
 * @remarks
 * The implementation owns transport, response validation, and workspace scope.
 *
 */
export interface DocumentPort {
  /**
   * Lists documents in the active workspace.
   *
   * @remarks
   * Cancellation stops requests that are no longer observed.
   *
   * @param query - Validated search, filter, sort, and pagination parameters.
   *
   * @param signal - Observer-owned cancellation signal.
   *
   * @returns Validated metadata without binary contents.
   *
   */
  readonly list: (
    query: ListDocumentsQuery,
    signal: AbortSignal,
  ) => Promise<DocumentCollection>;

  /**
   * Submits one file to the active workspace.
   *
   * @remarks
   * The API remains responsible for validating and persisting the file.
   *
   * @param file - User-selected file to upload.
   *
   * @param signal - Signal used to cancel the request.
   *
   * @returns Validated metadata for the stored document.
   *
   */
  readonly upload: (
    file: File,
    signal: AbortSignal,
  ) => Promise<DocumentMetadata>;

  /**
   * Changes the display name of one document in the active workspace.
   *
   * @remarks
   * The API validates the name and preserves the document's original content.
   *
   * @param documentId - Identifier returned in validated metadata.
   *
   * @param name - Replacement display name.
   *
   * @param signal - Signal used to cancel the request.
   *
   * @returns Validated metadata after the update commits.
   *
   */
  readonly rename: (
    documentId: string,
    name: string,
    signal: AbortSignal,
  ) => Promise<DocumentMetadata>;

  /**
   * Creates a new document with the source name and original content.
   *
   * @remarks
   * Each successful request creates a distinct copy in the active workspace.
   *
   * @param documentId - Identifier of the source document.
   *
   * @param signal - Signal used to cancel the request.
   *
   * @returns Validated metadata for the newly committed copy.
   *
   */
  readonly duplicate: (
    documentId: string,
    signal: AbortSignal,
  ) => Promise<DocumentMetadata>;

  /**
   * Removes one document and its original contents from the active workspace.
   *
   * @remarks
   * The API verifies that the document belongs to the configured workspace.
   *
   * @param documentId - Identifier returned in validated metadata.
   *
   * @param signal - Signal used to cancel the request.
   *
   * @returns A promise that resolves after the server confirms deletion.
   *
   */
  readonly remove: (documentId: string, signal: AbortSignal) => Promise<void>;

  /**
   * Retrieves the original binary contents of one document.
   *
   * @remarks
   * The identifier and active workspace are verified by the API.
   *
   * @param documentId - Identifier returned in validated metadata.
   *
   * @param signal - Signal used to cancel the request.
   *
   * @returns The PDF content supplied by the API.
   *
   */
  readonly download: (documentId: string, signal: AbortSignal) => Promise<Blob>;
}
