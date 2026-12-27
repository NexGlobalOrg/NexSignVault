import { z } from "zod";

import { utcTimestampSchema } from "@/time/index.js";

/**
 * Maximum one-based page accepted by the document collection contract.
 *
 * @remarks
 * It prevents unbounded page-number coercion at API boundaries.
 *
 */
const MAX_DOCUMENT_PAGE = 1_000;
/**
 * Maximum document rows accepted in one server page.
 *
 * @remarks
 * It keeps paginated responses bounded by the contract.
 *
 */
const MAX_DOCUMENT_PAGE_SIZE = 100;
/**
 * Default document rows returned by the server.
 *
 * @remarks
 * It matches the existing document-library page-size default.
 *
 */
const DEFAULT_DOCUMENT_PAGE_SIZE = 25;

/**
 * Runtime limits for the initial PDF document contract.
 *
 * @remarks
 * These values mirror the canonical OpenAPI metadata and upload description.
 *
 */
export const documentConstraints = {
  contentType: "application/pdf",
  maximumNameLength: 255,
  maximumSize: 10_485_760,
  minimumSize: 5,
} as const;

/**
 * Validates metadata returned by document upload and listing.
 *
 * @remarks
 * Content bytes are transported separately and never embedded in metadata.
 *
 */
export const documentMetadataSchema = z.strictObject({
  id: z.uuid(),
  name: z.string().min(1).max(documentConstraints.maximumNameLength),
  contentType: z.literal(documentConstraints.contentType),
  size: z
    .number()
    .int()
    .min(documentConstraints.minimumSize)
    .max(documentConstraints.maximumSize),
  createdAt: utcTimestampSchema,
});

/**
 * Validates a replacement name for an existing document.
 *
 * @remarks
 * The name remains unchanged but must include at least one non-whitespace
 * character and fit within the shared document metadata limit.
 *
 */
export const renameDocumentSchema = z.strictObject({
  name: z
    .string()
    .min(1)
    .max(documentConstraints.maximumNameLength)
    .regex(/\S/u),
});

/**
 * Validates a workspace document collection response.
 *
 * @remarks
 * Every item must satisfy the same schema as an upload response.
 *
 */
export const documentCollectionSchema = z.strictObject({
  items: z.array(documentMetadataSchema),
  page: z.number().int().min(1).max(MAX_DOCUMENT_PAGE),
  pageSize: z.number().int().min(1).max(MAX_DOCUMENT_PAGE_SIZE),
  totalItems: z.number().int().min(0),
  totalPages: z.number().int().min(0),
});

/**
 * Normalized document collection query values accepted by the HTTP boundary.
 *
 * @remarks
 * Search, size filtering, sorting and pagination are server-owned. Coercion
 * permits validated URL parameters without trusting their raw string shape.
 *
 */
export const listDocumentsQuerySchema = z.strictObject({
  search: z
    .string()
    .trim()
    .max(documentConstraints.maximumNameLength)
    .optional(),
  sizeRange: z.enum(["", "small", "medium", "large"]).default(""),
  page: z.coerce.number().int().min(1).max(MAX_DOCUMENT_PAGE).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_DOCUMENT_PAGE_SIZE)
    .default(DEFAULT_DOCUMENT_PAGE_SIZE),
  sortBy: z.enum(["name", "createdAt", "size"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

/**
 * Metadata identifying a persisted workspace PDF.
 *
 * @remarks
 * The binary content is obtained using the separate content operation.
 *
 */
export type DocumentMetadata = z.infer<typeof documentMetadataSchema>;

/**
 * Metadata returned by a workspace document-list request.
 *
 * @remarks
 * The collection contains no embedded binary file content.
 *
 */
export type DocumentCollection = z.infer<typeof documentCollectionSchema>;

/**
 * Represents normalized server-side document list parameters.
 *
 * @remarks
 * Output values are safe for query serialization and collection operations.
 *
 */
export type ListDocumentsQuery = z.infer<typeof listDocumentsQuerySchema>;
