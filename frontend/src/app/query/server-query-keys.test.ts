import { describe, expect, it } from "vitest";

import type { ListContactsQuery } from "@nexsignvault/validation/contacts";
import type { ListDocumentsQuery } from "@nexsignvault/validation/documents";

import { serverQueryKeys } from "@/app/query/server-query-keys.js";
import { currentSessionQueryKey } from "@/app/query/session-query-keys.js";
import { contactQueryKeys } from "@/modules/contacts/application/index.js";
import { documentQueryKeys } from "@/modules/documents/application/index.js";
import { envelopeQueryKeys } from "@/modules/envelopes/application/index.js";
import { globalSearchQueryKeys } from "@/modules/global-search/application/index.js";
import { templateQueryKeys } from "@/modules/templates/application/index.js";

/**
 * Workspace identifier used to build scoped query key expectations.
 *
 * @remarks
 * A single stable identifier keeps key assertions readable while the remaining
 * comparisons use a second identifier to prove workspace isolation.
 *
 */
const WORKSPACE_ID = "workspace-a";

/**
 * Contact list query used to verify leaf query keys keep filter parameters.
 *
 * @remarks
 * Every filter field is populated so key comparisons cover the full query
 * shape rather than defaults.
 *
 */
const contactQuery: ListContactsQuery = {
  page: 2,
  pageSize: 25,
  sortBy: "updatedAt",
  sortOrder: "desc",
  search: "mariana",
  status: "active",
};

/**
 * Document list query used to verify leaf query keys keep pagination and filters.
 *
 * @remarks
 * Sorting and size filtering differ from the contact fixture so the two
 * resources cannot accidentally produce interchangeable keys.
 *
 */
const documentQuery: ListDocumentsQuery = {
  page: 3,
  pageSize: 10,
  sortBy: "name",
  sortOrder: "asc",
  search: "agreement",
  sizeRange: "small",
};

describe("server query keys", () => {
  it("centralizes workspace-scoped roots for every server resource", () => {
    expect(serverQueryKeys.envelopes).toBe(envelopeQueryKeys);
    expect(serverQueryKeys.globalSearch).toBe(globalSearchQueryKeys);
    expect(serverQueryKeys.documents).toBe(documentQueryKeys);
    expect(serverQueryKeys.contacts).toBe(contactQueryKeys);
    expect(serverQueryKeys.templates).toBe(templateQueryKeys);
    expect(serverQueryKeys.session.current).toBe(currentSessionQueryKey);

    expect(currentSessionQueryKey(WORKSPACE_ID)).toEqual([
      "current-session",
      WORKSPACE_ID,
    ]);
    expect(documentQueryKeys.workspace(WORKSPACE_ID)).toEqual([
      "documents",
      WORKSPACE_ID,
    ]);
    expect(contactQueryKeys.workspace(WORKSPACE_ID)).toEqual([
      "contacts",
      WORKSPACE_ID,
    ]);
    expect(templateQueryKeys.workspace(WORKSPACE_ID)).toEqual([
      "templates",
      WORKSPACE_ID,
    ]);
  });
});

describe("server query key leaf parameters", () => {
  it("keeps active collection query parameters in leaf keys", () => {
    expect(documentQueryKeys.list(WORKSPACE_ID, documentQuery)).toEqual([
      "documents",
      WORKSPACE_ID,
      documentQuery,
    ]);
    expect(contactQueryKeys.list(WORKSPACE_ID, contactQuery)).toEqual([
      "contacts",
      WORKSPACE_ID,
      contactQuery,
    ]);
    expect(
      templateQueryKeys.list(WORKSPACE_ID, {
        search: "contract",
        status: "published",
      }),
    ).toEqual([
      "templates",
      WORKSPACE_ID,
      { search: "contract", status: "published" },
    ]);
    expect(documentQueryKeys.workspace(WORKSPACE_ID)).not.toEqual(
      documentQueryKeys.workspace("workspace-b"),
    );
    expect(contactQueryKeys.workspace(WORKSPACE_ID)).not.toEqual(
      templateQueryKeys.workspace(WORKSPACE_ID),
    );
  });
});
