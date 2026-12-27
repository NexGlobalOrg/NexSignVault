import { describe, expect, it } from "vitest";

import type { ListEnvelopesQuery } from "@nexsignvault/validation/envelopes";

import { envelopeQueryKeys } from "@/modules/envelopes/application/index.js";

/**
 * Top-level query segment shared by each workspace key.
 *
 * @remarks
 * The cache-key helpers prepend this segment to every operation scope.
 *
 */
const ENVELOPE_COLLECTION_KEY = "envelopes";
/**
 * Workspace used to verify cache separation between scopes.
 *
 * @remarks
 * Identical query parameters must not cross this boundary.
 *
 */
const FIRST_WORKSPACE_ID = "workspace-a";
/**
 * Second workspace used to compare otherwise identical list keys.
 *
 * @remarks
 * A distinct scope must result in a distinct query-cache identity.
 *
 */
const SECOND_WORKSPACE_ID = "workspace-b";

describe("envelopeQueryKeys", () => {
  it("scopes list keys to both workspace and normalized query", () => {
    const query: ListEnvelopesQuery = {
      page: 2,
      pageSize: 25,
      sortBy: "updatedAt",
      sortOrder: "desc",
      status: ["completed"],
    };

    expect(envelopeQueryKeys.all).toEqual([ENVELOPE_COLLECTION_KEY]);
    expect(envelopeQueryKeys.workspace(FIRST_WORKSPACE_ID)).toEqual([
      ENVELOPE_COLLECTION_KEY,
      FIRST_WORKSPACE_ID,
    ]);
    expect(envelopeQueryKeys.list(FIRST_WORKSPACE_ID, query)).toEqual([
      ENVELOPE_COLLECTION_KEY,
      FIRST_WORKSPACE_ID,
      "list",
      query,
    ]);
    expect(envelopeQueryKeys.list(SECOND_WORKSPACE_ID, query)).not.toEqual(
      envelopeQueryKeys.list(FIRST_WORKSPACE_ID, query),
    );
    expect(
      envelopeQueryKeys.list(FIRST_WORKSPACE_ID, { ...query, page: 1 }),
    ).not.toEqual(envelopeQueryKeys.list(FIRST_WORKSPACE_ID, query));
  });
});
