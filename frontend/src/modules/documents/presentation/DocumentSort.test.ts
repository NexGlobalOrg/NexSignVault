import { expect, it } from "vitest";

import type { DocumentMetadata } from "@nexsignvault/validation/documents";

import {
  filterAndSortDocuments,
  sortDocuments,
} from "@/modules/documents/presentation/DocumentSort.js";

/**
 * Stable document records with differing name, size and creation time.
 *
 * @remarks
 * Identifier order is intentionally independent of all primary sort keys.
 *
 */
const DOCUMENT_IDS = {
  file10: "c15d87c4-c9bc-48e7-bb5b-1e1dc257b99c",
  file2: "a15d87c4-c9bc-48e7-bb5b-1e1dc257b99c",
  alpha: "b15d87c4-c9bc-48e7-bb5b-1e1dc257b99c",
} as const;
/**
 * Contract media type used by the document metadata fixtures.
 *
 * @remarks
 * These tests verify sorting and do not parse document bytes.
 *
 */
const PDF_MEDIA_TYPE = "application/pdf";

/**
 * Persisted documents with distinct dates, sizes and filename order.
 *
 * @remarks
 * Fixture identifiers deliberately do not match any primary sort key.
 *
 */
const DOCUMENTS: readonly DocumentMetadata[] = [
  {
    id: DOCUMENT_IDS.file10,
    name: "file10.pdf",
    contentType: PDF_MEDIA_TYPE,
    size: 20,
    createdAt: "2025-01-08T10:00:00.000Z",
  },
  {
    id: DOCUMENT_IDS.file2,
    name: "File2.pdf",
    contentType: PDF_MEDIA_TYPE,
    size: 5,
    createdAt: "2025-01-09T10:00:00.000Z",
  },
  {
    id: DOCUMENT_IDS.alpha,
    name: "alpha.pdf",
    contentType: PDF_MEDIA_TYPE,
    size: 10,
    createdAt: "2025-01-07T10:00:00.000Z",
  },
];
/**
 * Extracts identifiers in display order for focused sorting assertions.
 *
 * @remarks
 * Expected lists avoid comparing copied metadata objects.
 *
 * @param order - Selected document ordering.
 *
 * @returns Stable identifiers in sorted order.
 *
 */
function sortedIds(
  order: "newest" | "oldest" | "name" | "largest" | "smallest",
): string[] {
  return sortDocuments(DOCUMENTS, order, "en").map(({ id }) => id);
}

it("sorts names naturally with the active locale", () => {
  expect(sortedIds("name")).toEqual([
    DOCUMENT_IDS.alpha,
    DOCUMENT_IDS.file2,
    DOCUMENT_IDS.file10,
  ]);
});

it("sorts newest creation dates first", () => {
  expect(sortedIds("newest")).toEqual([
    DOCUMENT_IDS.file2,
    DOCUMENT_IDS.file10,
    DOCUMENT_IDS.alpha,
  ]);
});

it("sorts oldest creation dates first", () => {
  expect(sortedIds("oldest")).toEqual([
    DOCUMENT_IDS.alpha,
    DOCUMENT_IDS.file10,
    DOCUMENT_IDS.file2,
  ]);
});

it("sorts sizes from largest to smallest", () => {
  expect(sortedIds("largest")).toEqual([
    DOCUMENT_IDS.file10,
    DOCUMENT_IDS.alpha,
    DOCUMENT_IDS.file2,
  ]);
});

it("sorts sizes from smallest to largest", () => {
  expect(sortedIds("smallest")).toEqual([
    DOCUMENT_IDS.file2,
    DOCUMENT_IDS.alpha,
    DOCUMENT_IDS.file10,
  ]);
});

it("uses identifiers to break ties and preserves the source collection", () => {
  const documents = DOCUMENTS.map((item) => ({ ...item, size: 10 }));
  const sorted = sortDocuments(documents, "largest", "en");

  expect(sorted.map(({ id }) => id)).toEqual([
    DOCUMENT_IDS.file2,
    DOCUMENT_IDS.alpha,
    DOCUMENT_IDS.file10,
  ]);
  expect(documents[0]?.id).toBe(DOCUMENT_IDS.file10);
});

it("filters by normalized filename and size before sorting", () => {
  const filtered = filterAndSortDocuments(DOCUMENTS, {
    locale: "en",
    search: "file",
    sizeRange: "small",
    sortOrder: "name",
  });

  expect(filtered.map(({ id }) => id)).toEqual([
    DOCUMENT_IDS.file2,
    DOCUMENT_IDS.file10,
  ]);
});
