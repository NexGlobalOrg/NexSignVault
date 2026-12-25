import type { DocumentMetadata } from "@nexsignvault/validation/documents";

/**
 * Persisted PDF metadata and original binary content.
 *
 * @remarks
 * Storage adapters scope this value to the workspace supplied separately.
 *
 */
export interface StoredDocument {
  /**
   * Validated metadata exposed by the document API.
   *
   * @remarks
   * The identifier is unique within the workspace.
   *
   */
  readonly metadata: DocumentMetadata;
  /**
   * Original uploaded PDF bytes.
   *
   * @remarks
   * Its size must match the metadata before storage or retrieval.
   *
   */
  readonly content: Blob;
}

/**
 * Persistence operations needed by the mock document application.
 *
 * @remarks
 * Every operation explicitly scopes records to one workspace.
 *
 */
export interface DocumentStore {
  /**
   * Saves one document without replacing an existing identifier.
   *
   * @remarks
   * Both metadata and bytes belong to the same committed record.
   *
   * @param workspaceId - Workspace owning the record.
   *
   * @param document - Metadata and content to persist atomically.
   *
   * @returns A promise that resolves after the write commits.
   *
   */
  readonly save: (
    workspaceId: string,
    document: StoredDocument,
  ) => Promise<void>;
  /**
   * Reads all documents belonging to one workspace.
   *
   * @remarks
   * Implementations must not include records from other workspaces.
   *
   * @param workspaceId - Workspace whose documents are requested.
   *
   * @returns Persisted workspace records.
   *
   */
  readonly list: (workspaceId: string) => Promise<readonly StoredDocument[]>;
  /**
   * Retrieves one document within a workspace.
   *
   * @remarks
   * A missing scoped key must not reveal records in other workspaces.
   *
   * @param workspaceId - Workspace whose record is requested.
   *
   * @param documentId - Stable document identifier.
   *
   * @returns The stored record or null when the scoped identifier is absent.
   *
   */
  readonly read: (
    workspaceId: string,
    documentId: string,
  ) => Promise<StoredDocument | null>;

  /**
   * Atomically changes the name of a document inside one workspace.
   *
   * @remarks
   * The original content and other metadata are preserved.
   *
   * @param workspaceId - Workspace whose record is being renamed.
   *
   * @param documentId - Stable identifier of the target document.
   *
   * @param name - Validated replacement display name.
   *
   * @returns Updated metadata or null when the scoped identifier is absent.
   *
   */
  readonly rename: (
    workspaceId: string,
    documentId: string,
    name: string,
  ) => Promise<DocumentMetadata | null>;

  /**
   * Removes one document and its content from the selected workspace.
   *
   * @remarks
   * A missing scoped key returns false without revealing other workspaces.
   *
   * @param workspaceId - Workspace whose record is being removed.
   *
   * @param documentId - Stable identifier of the target document.
   *
   * @returns Whether a scoped document was removed.
   *
   */
  readonly remove: (
    workspaceId: string,
    documentId: string,
  ) => Promise<boolean>;
}
