import { describe, expect, it } from "vitest";

import {
  globalSearchQuerySchema,
  globalSearchResponseSchema,
} from "@/search/global-search-schemas.js";

/**
 * Query text shared by schema normalization and result-limit test cases.
 *
 * @remarks
 * Shared query text keeps normalization expectations consistent in this suite.
 *
 */
const SEARCH_QUERY_TEXT = "Acme";
/**
 * Timestamp used to keep the valid response fixture deterministic.
 *
 * @remarks
 * A fixed timestamp keeps the valid response fixture deterministic.
 *
 */
const ENVELOPE_TIMESTAMP = "2025-01-08T12:00:00.000Z";

describe("global search schemas", () => {
  it("trims a valid query and applies the default bounded result count", () => {
    expect(
      globalSearchQuerySchema.parse({ q: `  ${SEARCH_QUERY_TEXT}  ` }),
    ).toEqual({
      q: SEARCH_QUERY_TEXT,
      limit: 10,
    });
  });

  it("rejects short queries, oversized limits, and unknown parameters", () => {
    expect(globalSearchQuerySchema.safeParse({ q: "a" }).success).toBe(false);
    expect(
      globalSearchQuerySchema.safeParse({
        q: SEARCH_QUERY_TEXT,
        limit: 21,
      }).success,
    ).toBe(false);
    expect(
      globalSearchQuerySchema.safeParse({ q: SEARCH_QUERY_TEXT, offset: 1 })
        .success,
    ).toBe(false);
  });

  it("validates response items with the canonical envelope record contract", () => {
    const item = {
      id: "NX-2025-001",
      title: "Agreement",
      recipientEmail: "recipient@example.test",
      status: "draft",
      createdAt: ENVELOPE_TIMESTAMP,
      updatedAt: ENVELOPE_TIMESTAMP,
    };

    expect(
      globalSearchResponseSchema.parse({
        items: [item],
        total: 1,
        hasMore: false,
      }),
    ).toEqual({ items: [item], total: 1, hasMore: false });
    expect(
      globalSearchResponseSchema.safeParse({
        items: [{ ...item, id: "invalid" }],
        total: 1,
        hasMore: false,
      }).success,
    ).toBe(false);
  });
});
