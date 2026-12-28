import dexie, { type Table } from "dexie";

import {
  documentMetadataSchema,
  renameDocumentSchema,
  type DocumentMetadata,
} from "@nexsignvault/validation/documents";

import { DocumentPersistenceError } from "@/documents/application/errors/document-persistence-error.js";
import type {
  DocumentStore,
  StoredDocument,
} from "@/documents/application/ports/document-store.js";

/**
 * Default IndexedDB database dedicated to workspace document content.
 *
 * @remarks
 * It is separate from the existing envelope database and its migrations.
 *
 */
const defaultDatabaseName = "nexsignvault-mock-documents";
/**
 * Diagnostic used when a stored document's structure or key is invalid.
 *
 * @remarks
 * Callers receive a stable persistence error without exposing stored content.
 *
 */
const invalidDocumentMessage = "Stored mock document is invalid.";

/**
 * IndexedDB record keyed by workspace and document identifier.
 *
 * @remarks
 * The duplicated key is checked against metadata when records are read.
 *
 */
interface DocumentRecord extends StoredDocument {
  /**
   * Workspace owning the stored record.
   *
   * @remarks
   * It forms the first part of the compound primary key.
   *
   */
  readonly workspaceId: string;
  /**
   * Document identifier forming the second part of the primary key.
   *
   * @remarks
   * Its value must agree with the stored metadata identifier.
   *
   */
  readonly id: string;
}

/**
 * IndexedDB schema for independent workspace document records.
 *
 * @remarks
 * Each record contains its metadata and binary content in one transaction.
 *
 */
class DocumentDatabase extends dexie {
  /**
   * Workspace-keyed document table.
   *
   * @remarks
   * The workspace index supports collection reads without mixing owners.
   *
   */
  readonly documents: Table<DocumentRecord, [string, string]>;

  /**
   * Opens the initial document schema.
   *
   * @remarks
   * The workspace index and compound key are created together.
   *
   * @param name - Database name, optionally isolated by a unit test.
   *
   * @returns The document table is bound to the initial schema.
   *
   */
  constructor(name: string) {
    super(name);
    this.version(1).stores({ documents: "&[workspaceId+id],workspaceId" });
    this.documents = this.table("documents");
  }
}

/**
 * Parses untrusted persisted document metadata.
 *
 * @remarks
 * A schema mismatch is reported as a persistence failure.
 *
 * @param value - Metadata value read from storage.
 *
 * @returns Metadata matching the shared document contract.
 *
 * @throws {DocumentPersistenceError} When the value is malformed.
 *
 */
function parseMetadata(value: unknown): DocumentMetadata {
  const parsed = documentMetadataSchema.safeParse(value);
  const isValid = parsed.success;
  if (!isValid) {
    throw new DocumentPersistenceError(invalidDocumentMessage);
  }
  return parsed.data;
}

/**
 * Validates a stored record before it crosses the persistence boundary.
 *
 * @remarks
 * Corrupt records are rejected instead of being silently dropped.
 *
 * @param record - Database value read or about to be written.
 *
 * @param workspaceId - Workspace required by the current operation.
 *
 * @returns The validated metadata and matching binary content.
 *
 * @throws {DocumentPersistenceError} When stored data is malformed or mis-keyed.
 *
 */
function validateRecord(record: unknown, workspaceId: string): StoredDocument {
  const isObject = typeof record === "object" && record !== null;
  if (!isObject) {
    throw new DocumentPersistenceError(invalidDocumentMessage);
  }
  const values = Object.entries(record);
  const fields: Record<string, unknown> = Object.fromEntries(values);
  const metadata = parseMetadata(fields["metadata"]);
  const content = fields["content"];
  const hasBlobContent = content instanceof Blob;
  if (!hasBlobContent) {
    throw new DocumentPersistenceError(
      "Stored mock document has invalid content.",
    );
  }
  const isValid =
    fields["workspaceId"] === workspaceId &&
    fields["id"] === metadata.id &&
    content.size === metadata.size &&
    content.type === metadata.contentType;
  if (!isValid) {
    throw new DocumentPersistenceError(invalidDocumentMessage);
  }
  return { metadata, content };
}

/**
 * Persists original document bytes and metadata in IndexedDB.
 *
 * @remarks
 * The compound key prevents a workspace from reading another workspace's data.
 *
 */
export class DexieDocumentStore implements DocumentStore {
  /**
   * Database connection owned for the lifetime of this adapter.
   *
   * @remarks
   * Tests may close an isolated connection after each case.
   *
   */
  private readonly database: DocumentDatabase;

  /**
   * Creates the adapter using the default or isolated database name.
   *
   * @remarks
   * Isolated names keep unit tests away from the default browser database.
   *
   * @param name - Optional database name used to isolate test data.
   *
   * @returns The adapter owns a connection to the selected database.
   *
   */
  constructor(name = defaultDatabaseName) {
    this.database = new DocumentDatabase(name);
  }

  /**
   * Persists a new document without overwriting an existing key.
   *
   * @remarks
   * The metadata and content are validated before the atomic insert.
   *
   * @param workspaceId - Workspace owning the document.
   *
   * @param document - Metadata and original PDF bytes.
   *
   * @returns A promise that resolves when the write commits.
   *
   * @throws {DocumentPersistenceError} If data is invalid or the write fails.
   *
   */
  async save(workspaceId: string, document: StoredDocument): Promise<void> {
    const record = { workspaceId, id: document.metadata.id, ...document };
    validateRecord(record, workspaceId);
    try {
      await this.database.documents.add(record);
    } catch (error) {
      throw new DocumentPersistenceError("Unable to store mock document.", {
        cause: error,
      });
    }
  }

  /**
   * Reads and validates all records for one workspace.
   *
   * @remarks
   * Invalid records produce a failure rather than an incomplete collection.
   *
   * @param workspaceId - Workspace whose documents are requested.
   *
   * @returns Validated records belonging to the requested workspace.
   *
   * @throws {DocumentPersistenceError} If storage fails or a record is invalid.
   *
   */
  async list(workspaceId: string): Promise<readonly StoredDocument[]> {
    let records: DocumentRecord[];
    try {
      records = await this.database.documents
        .where("workspaceId")
        .equals(workspaceId)
        .toArray();
    } catch (error) {
      throw new DocumentPersistenceError("Unable to list mock documents.", {
        cause: error,
      });
    }
    return records.map((record) => validateRecord(record, workspaceId));
  }

  /**
   * Reads one document by its workspace-scoped key.
   *
   * @remarks
   * Records from other workspaces cannot satisfy the compound key lookup.
   *
   * @param workspaceId - Workspace owning the document.
   *
   * @param documentId - Requested document identifier.
   *
   * @returns The validated record or null if no scoped record exists.
   *
   * @throws {DocumentPersistenceError} If storage fails or a record is invalid.
   *
   */
  async read(
    workspaceId: string,
    documentId: string,
  ): Promise<StoredDocument | null> {
    let record: DocumentRecord | undefined;
    try {
      record = await this.database.documents.get([workspaceId, documentId]);
    } catch (error) {
      throw new DocumentPersistenceError("Unable to read mock document.", {
        cause: error,
      });
    }
    const hasRecord = record !== undefined;
    return hasRecord ? validateRecord(record, workspaceId) : null;
  }

  /**
   * Renames one workspace document in an atomic read-write transaction.
   *
   * @remarks
   * Existing bytes and metadata other than the name remain unchanged.
   *
   * @param workspaceId - Workspace owning the document.
   *
   * @param documentId - Scoped document identifier.
   *
   * @param name - Validated replacement name.
   *
   * @returns Updated metadata or null if the document is not found.
   *
   * @throws {DocumentPersistenceError} If data is invalid or storage fails.
   *
   */
  async rename(
    workspaceId: string,
    documentId: string,
    name: string,
  ): Promise<DocumentMetadata | null> {
    const validName = renameDocumentSchema.safeParse({ name });
    const isInvalidName = !validName.success;
    if (isInvalidName) {
      throw new DocumentPersistenceError(
        "Replacement document name is invalid.",
      );
    }
    try {
      return await this.database.transaction(
        "rw",
        this.database.documents,
        async () => {
          const record = await this.database.documents.get([
            workspaceId,
            documentId,
          ]);
          const isMissing = record === undefined;
          if (isMissing) return null;
          const current = validateRecord(record, workspaceId);
          const metadata = { ...current.metadata, name: validName.data.name };
          await this.database.documents.put({ ...record, metadata });
          return metadata;
        },
      );
    } catch (error) {
      throw new DocumentPersistenceError("Unable to rename mock document.", {
        cause: error,
      });
    }
  }

  /**
   * Deletes one validated document record within its workspace transaction.
   *
   * @remarks
   * The compound key prevents deletion from affecting another workspace.
   *
   * @param workspaceId - Workspace owning the record.
   *
   * @param documentId - Scoped identifier of the record to delete.
   *
   * @returns Whether the scoped record existed and was removed.
   *
   * @throws {DocumentPersistenceError} If storage fails or a record is invalid.
   *
   */
  async remove(workspaceId: string, documentId: string): Promise<boolean> {
    try {
      return await this.database.transaction(
        "rw",
        this.database.documents,
        async () => {
          const key: [string, string] = [workspaceId, documentId];
          const record = await this.database.documents.get(key);
          const isMissing = record === undefined;
          if (isMissing) return false;
          validateRecord(record, workspaceId);
          await this.database.documents.delete(key);
          return true;
        },
      );
    } catch (error) {
      throw new DocumentPersistenceError("Unable to remove mock document.", {
        cause: error,
      });
    }
  }

  /**
   * Closes this adapter's IndexedDB connection.
   *
   * @remarks
   * Closing is useful for releasing isolated connections after unit tests.
   *
   * @returns The connection is closed.
   *
   */
  close(): void {
    this.database.close();
  }
}
