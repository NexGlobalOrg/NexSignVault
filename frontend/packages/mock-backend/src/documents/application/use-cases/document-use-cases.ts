import {
  documentConstraints,
  documentMetadataSchema,
  type DocumentCollection,
  type DocumentMetadata,
  type ListDocumentsQuery,
} from "@nexsignvault/validation/documents";
import { serializeUtcTimestamp } from "@nexsignvault/validation/time";

import type { DocumentStore } from "@/documents/application/ports/document-store.js";

/**
 * Upper byte boundary for the small document size range.
 *
 * @remarks
 * It mirrors the shared 1 MiB document filter boundary.
 *
 */
const SMALL_DOCUMENT_LIMIT = 1_048_576;

/**
 * Upper byte boundary for the medium document size range.
 *
 * @remarks
 * It mirrors the shared 5 MiB document filter boundary.
 *
 */
const MEDIUM_DOCUMENT_LIMIT = 5_242_880;

/**
 * Compares document metadata using one validated server sort selection.
 *
 * @remarks
 * Equal primary values use stable identifier ordering so pagination is
 * deterministic across repeated requests.
 *
 * @param left - First document in the comparison.
 *
 * @param right - Second document in the comparison.
 *
 * @param query - Validated field and direction selection.
 *
 * @returns A negative, zero, or positive ordering result.
 *
 */
function compareDocumentMetadata(
  left: DocumentMetadata,
  right: DocumentMetadata,
  query: ListDocumentsQuery,
): number {
  let compared = 0;
  switch (query.sortBy) {
    case "name":
      compared = left.name.localeCompare(right.name, undefined, {
        numeric: true,
        sensitivity: "base",
      });
      break;
    case "createdAt":
      compared = left.createdAt.localeCompare(right.createdAt);
      break;
    case "size":
      compared = left.size - right.size;
      break;
  }
  const hasComparedValue = compared !== 0;
  if (hasComparedValue) {
    const isAscending = query.sortOrder === "asc";
    return isAscending ? compared : -compared;
  }
  return left.id.localeCompare(right.id);
}

/**
 * Checks normalized server-side search and size filter values.
 *
 * @remarks
 * These boundaries mirror the shared document size filter ranges.
 *
 * @param item - Document metadata considered for the collection.
 *
 * @param search - Optional normalized filename search.
 *
 * @param sizeRange - Optional selected size range.
 *
 * @returns Whether the document belongs in the matching collection.
 *
 */
function matchesDocumentQuery(
  item: DocumentMetadata,
  search: string | undefined,
  sizeRange: ListDocumentsQuery["sizeRange"],
): boolean {
  const normalizedSearch = search?.toLocaleLowerCase();
  const matchesSize = matchesDocumentSize(item.size, sizeRange);
  const isSearchAbsent =
    normalizedSearch === undefined || normalizedSearch.length === 0;
  if (isSearchAbsent) return matchesSize;
  const matchesSearch = item.name
    .toLocaleLowerCase()
    .includes(normalizedSearch);
  return matchesSearch && matchesSize;
}

/**
 * Checks one server-side document size range.
 *
 * @remarks
 * An empty range includes every validated document size.
 *
 * @param size - Exact stored document byte count.
 *
 * @param range - Selected server size range.
 *
 * @returns Whether the byte count belongs to the range.
 *
 */
function matchesDocumentSize(
  size: number,
  range: ListDocumentsQuery["sizeRange"],
): boolean {
  switch (range) {
    case "small":
      return size <= SMALL_DOCUMENT_LIMIT;
    case "medium":
      return size > SMALL_DOCUMENT_LIMIT && size <= MEDIUM_DOCUMENT_LIMIT;
    case "large":
      return size > MEDIUM_DOCUMENT_LIMIT;
    case "":
      return true;
  }
}

/**
 * Applies filtering, sorting and slicing to a workspace document collection.
 *
 * @remarks
 * The result is deterministic and includes workspace-wide match totals.
 *
 * @param records - Persisted workspace document records.
 *
 * @param query - Validated collection query.
 *
 * @returns The matching current page and collection totals.
 *
 */
function createDocumentCollection(
  records: Awaited<ReturnType<DocumentStore["list"]>>,
  query: ListDocumentsQuery,
): DocumentCollection {
  const filtered = records
    .map((record) => record.metadata)
    .filter((item) =>
      matchesDocumentQuery(item, query.search, query.sizeRange),
    );
  filtered.sort((left, right) => compareDocumentMetadata(left, right, query));
  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / query.pageSize);
  const hasNoPages = totalPages === 0;
  const currentPage = hasNoPages ? 1 : Math.min(query.page, totalPages);
  const start = (currentPage - 1) * query.pageSize;
  return {
    items: filtered.slice(start, start + query.pageSize),
    page: currentPage,
    pageSize: query.pageSize,
    totalItems,
    totalPages,
  };
}

/**
 * Creates workspace-scoped document operations over a persistence port.
 *
 * @remarks
 * Identifiers and timestamps can be supplied by tests; production mock
 * composition uses the browser's UUID generator and clock.
 *
 * @param store - Persistence port for metadata and original document bytes.
 *
 * @param createId - Source of new document identifiers.
 *
 * @param clock - Source of document creation timestamps.
 *
 * @returns Upload, list, and content-read operations for validated inputs.
 *
 */
export function createDocumentUseCases(
  store: DocumentStore,
  createId: () => string = () => crypto.randomUUID(),
  clock: () => Date = () => new Date(),
) {
  /**
   * Persists validated PDF content and constructs its public metadata.
   *
   * @remarks
   * The storage write must complete before metadata is returned.
   *
   * @param workspaceId - Workspace owning the uploaded PDF.
   *
   * @param name - Original filename from the multipart request.
   *
   * @param content - Validated PDF bytes.
   *
   * @returns Metadata for the newly committed document.
   *
   * @throws {Error} If generated metadata violates the shared contract.
   *
   */
  async function upload(
    workspaceId: string,
    name: string,
    content: Blob,
  ): Promise<DocumentMetadata> {
    const metadata = documentMetadataSchema.parse({
      id: createId(),
      name,
      contentType: documentConstraints.contentType,
      size: content.size,
      createdAt: serializeUtcTimestamp(clock()),
    });
    await store.save(workspaceId, { metadata, content });
    return metadata;
  }

  /**
   * Lists workspace documents in reverse creation order.
   *
   * @remarks
   * Identifier ordering breaks timestamp ties deterministically.
   *
   * @param workspaceId - Workspace whose documents are requested.
   *
   * @param query - Validated search, filter, sort and pagination parameters.
   *
   * @returns Document metadata without embedding file content.
   *
   */
  async function list(
    workspaceId: string,
    query: ListDocumentsQuery,
  ): Promise<DocumentCollection> {
    const records = await store.list(workspaceId);
    return createDocumentCollection(records, query);
  }

  return {
    upload,
    list,
    read: store.read.bind(store),
    rename: store.rename.bind(store),
    remove: store.remove.bind(store),
    duplicate: createDuplicateOperation(store, upload),
  };
}

/**
 * Binds copy creation to the document store and upload operation.
 *
 * @remarks
 * Every successful call generates a new identifier and creation timestamp.
 *
 * @param store - Workspace-scoped document persistence.
 *
 * @param upload - Operation that commits validated content under a new ID.
 *
 * @returns A scoped operation that duplicates one document.
 *
 */
function createDuplicateOperation(
  store: DocumentStore,
  upload: (
    workspaceId: string,
    name: string,
    content: Blob,
  ) => Promise<DocumentMetadata>,
) {
  /**
   * Creates an independent document from the scoped source content.
   *
   * @remarks
   * The original name and bytes are preserved without modifying the source.
   *
   * @param workspaceId - Workspace owning the source and copy.
   *
   * @param documentId - Identifier of the source document.
   *
   * @returns Committed copy metadata, or null when the source is missing.
   *
   */
  return async function duplicate(
    workspaceId: string,
    documentId: string,
  ): Promise<DocumentMetadata | null> {
    const source = await store.read(workspaceId, documentId);
    const isMissing = source === null;
    if (isMissing) return null;
    return upload(workspaceId, source.metadata.name, source.content);
  };
}
