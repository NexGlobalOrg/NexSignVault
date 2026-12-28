import { describe, expect, it } from "vitest";

import type { components } from "@nexsignvault/contracts";

import {
  documentCollectionSchema,
  documentConstraints,
  documentMetadataSchema,
  renameDocumentSchema,
} from "@/documents/document-schemas.js";

/**
 * Metadata matching the generated document contract.
 *
 * @remarks
 * Individual tests alter this fixture to exercise boundary validation.
 *
 */
const metadata: components["schemas"]["DocumentMetadata"] = {
  id: "015d87c4-c9bc-48e7-bb5b-1e1dc257b99c",
  name: "agreement.pdf",
  contentType: "application/pdf",
  size: documentConstraints.minimumSize,
  createdAt: "2025-01-08T10:00:00.000Z",
};

describe("document metadata validation", () => {
  it("accepts valid paginated workspace collection metadata", () => {
    expect(
      documentCollectionSchema.parse({
        items: [metadata],
        page: 1,
        pageSize: 25,
        totalItems: 1,
        totalPages: 1,
      }),
    ).toEqual({
      items: [metadata],
      page: 1,
      pageSize: 25,
      totalItems: 1,
      totalPages: 1,
    });
  });

  it("validates replacement names without changing their supplied value", () => {
    const longest = "x".repeat(documentConstraints.maximumNameLength);
    expect(renameDocumentSchema.parse({ name: longest })).toEqual({
      name: longest,
    });
    expect(renameDocumentSchema.parse({ name: " name " })).toEqual({
      name: " name ",
    });
    for (const name of ["", " \t", `${longest}x`]) {
      expect(renameDocumentSchema.safeParse({ name }).success).toBe(false);
    }
    expect(
      renameDocumentSchema.safeParse({ name: "valid", extra: true }).success,
    ).toBe(false);
  });

  it.each([
    { ...metadata, id: "invalid" },
    { ...metadata, name: "" },
    {
      ...metadata,
      name: "x".repeat(documentConstraints.maximumNameLength + 1),
    },
    { ...metadata, contentType: "text/plain" },
    { ...metadata, size: documentConstraints.minimumSize - 1 },
    { ...metadata, size: documentConstraints.maximumSize + 1 },
    { ...metadata, createdAt: "invalid" },
    { ...metadata, unexpected: true },
  ])("rejects metadata outside the document contract", (candidate) => {
    expect(documentMetadataSchema.safeParse(candidate).success).toBe(false);
  });
});
