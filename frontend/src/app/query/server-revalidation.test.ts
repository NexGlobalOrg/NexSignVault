import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import type { ListContactsQuery } from "@nexsignvault/validation/contacts";
import type { ListDocumentsQuery } from "@nexsignvault/validation/documents";

import {
  getServerResourceQueryKeys,
  revalidateServerState,
  serverMutationRevalidationPolicy,
} from "@/app/query/server-revalidation.js";
import { currentSessionQueryKey } from "@/app/query/session-query-keys.js";
import { contactQueryKeys } from "@/modules/contacts/application/index.js";
import { documentQueryKeys } from "@/modules/documents/application/index.js";
import { envelopeQueryKeys } from "@/modules/envelopes/application/index.js";
import { globalSearchQueryKeys } from "@/modules/global-search/application/index.js";
import { templateQueryKeys } from "@/modules/templates/application/index.js";

/**
 * Resource name asserted for envelope-scoped revalidation.
 *
 * @remarks
 * Envelope cache keys are registered under this resource in the mutation
 * policy and must not change independently of the tests.
 *
 */
const ENVELOPES_RESOURCE = "envelopes";

/**
 * Resource name asserted for workspace search revalidation.
 *
 * @remarks
 * Envelope mutations also refresh search results because persisted envelopes
 * are searchable.
 *
 */
const GLOBAL_SEARCH_RESOURCE = "global-search";

/**
 * Expected number of query function invocations after one revalidation.
 *
 * @remarks
 * One initial fetch plus one refetch of the same cached query produces two
 * calls; unaffected queries stay at one call.
 *
 */
const REFETCHED_CALL_COUNT = 2;

/**
 * Active workspace identifier used by revalidation fixtures.
 *
 * @remarks
 * A second workspace identifier is used in tests that prove cache isolation.
 *
 */
const WORKSPACE_ID = "workspace-a";

/**
 * Contact list query used to seed cached contact queries.
 *
 * @remarks
 * Populated filters ensure revalidation covers nested filter query keys.
 *
 */
const contactQuery: ListContactsQuery = {
  page: 1,
  pageSize: 100,
  sortBy: "updatedAt",
  sortOrder: "desc",
  search: "ana",
  status: "active",
};

/**
 * Document list query used to seed cached document queries.
 *
 * @remarks
 * Populated filters ensure revalidation covers the document workspace root
 * without matching contact keys.
 *
 */
const documentQuery: ListDocumentsQuery = {
  page: 2,
  pageSize: 10,
  sortBy: "name",
  sortOrder: "asc",
  sizeRange: "small",
};

/**
 * Creates an isolated query client with deterministic retry behavior.
 *
 * @remarks
 * Disabled retries and garbage collection keep refetch counts and failure
 * states deterministic across tests.
 *
 * @returns Query client for revalidation tests.
 *
 */
function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity, retry: false, staleTime: 0 },
    },
  });
}

describe("server revalidation policy", () => {
  it("maps every mutation to only its affected server resources", () => {
    expect(serverMutationRevalidationPolicy.envelopeCreate).toEqual([
      ENVELOPES_RESOURCE,
      GLOBAL_SEARCH_RESOURCE,
    ]);
    expect(serverMutationRevalidationPolicy.envelopeLifecycle).toEqual([
      ENVELOPES_RESOURCE,
      GLOBAL_SEARCH_RESOURCE,
    ]);
    expect(serverMutationRevalidationPolicy.documentUpload).toEqual([
      "documents",
    ]);
    expect(serverMutationRevalidationPolicy.documentRename).toEqual([
      "documents",
    ]);
    expect(serverMutationRevalidationPolicy.documentDuplicate).toEqual([
      "documents",
    ]);
    expect(serverMutationRevalidationPolicy.documentDelete).toEqual([
      "documents",
    ]);
    expect(serverMutationRevalidationPolicy.contactCreate).toEqual([
      "contacts",
    ]);
    expect(serverMutationRevalidationPolicy.contactUpdate).toEqual([
      "contacts",
    ]);
    expect(serverMutationRevalidationPolicy.contactDuplicate).toEqual([
      "contacts",
    ]);
    expect(serverMutationRevalidationPolicy.templateCreate).toEqual([
      "templates",
    ]);
    expect(serverMutationRevalidationPolicy.templateUpdate).toEqual([
      "templates",
    ]);
    expect(serverMutationRevalidationPolicy.templateDuplicate).toEqual([
      "templates",
    ]);
    expect(serverMutationRevalidationPolicy.sessionPreferencesUpdate).toEqual([
      "session",
    ]);
  });
});

describe("server revalidation resource roots", () => {
  it("resolves workspace-scoped roots for every server resource", () => {
    expect(
      getServerResourceQueryKeys(ENVELOPES_RESOURCE, WORKSPACE_ID),
    ).toEqual([envelopeQueryKeys.workspace(WORKSPACE_ID)]);
    expect(
      getServerResourceQueryKeys(GLOBAL_SEARCH_RESOURCE, WORKSPACE_ID),
    ).toEqual([globalSearchQueryKeys.workspace(WORKSPACE_ID)]);
    expect(getServerResourceQueryKeys("documents", WORKSPACE_ID)).toEqual([
      documentQueryKeys.workspace(WORKSPACE_ID),
    ]);
    expect(getServerResourceQueryKeys("contacts", WORKSPACE_ID)).toEqual([
      contactQueryKeys.workspace(WORKSPACE_ID),
    ]);
    expect(getServerResourceQueryKeys("templates", WORKSPACE_ID)).toEqual([
      templateQueryKeys.workspace(WORKSPACE_ID),
    ]);
    expect(getServerResourceQueryKeys("session", WORKSPACE_ID)).toEqual([
      currentSessionQueryKey(WORKSPACE_ID),
    ]);
  });
});

describe("server revalidation workspace scope", () => {
  it("invalidates and refetches only affected workspace resource queries", async () => {
    const client = createClient();
    const documentList = vi.fn().mockResolvedValue({ items: [] });
    const contactList = vi.fn().mockResolvedValue({ items: [] });
    const otherWorkspaceList = vi.fn().mockResolvedValue({ items: [] });
    const documentKey = documentQueryKeys.list(WORKSPACE_ID, documentQuery);
    const contactKey = contactQueryKeys.list(WORKSPACE_ID, contactQuery);
    const otherWorkspaceKey = documentQueryKeys.list(
      "workspace-b",
      documentQuery,
    );
    await client.query({ queryFn: documentList, queryKey: documentKey });
    await client.query({ queryFn: contactList, queryKey: contactKey });
    await client.query({
      queryFn: otherWorkspaceList,
      queryKey: otherWorkspaceKey,
    });

    const result = await revalidateServerState(client, {
      mutation: "documentUpload",
      workspaceId: WORKSPACE_ID,
    });

    expect(result.failedResources).toEqual([]);
    expect(documentList).toHaveBeenCalledTimes(REFETCHED_CALL_COUNT);
    expect(documentList.mock.calls[1]?.[0]).toMatchObject({
      queryKey: documentKey,
    });
    expect(contactList).toHaveBeenCalledTimes(1);
    expect(otherWorkspaceList).toHaveBeenCalledTimes(1);
    expect(client.getQueryData(documentKey)).toEqual({ items: [] });
  });
});

describe("server revalidation cached filter scopes", () => {
  it("refetches every cached filter scope for the affected resource", async () => {
    const client = createClient();
    const firstQuery = { ...contactQuery, search: "ana" };
    const secondQuery = {
      ...contactQuery,
      search: "bruno",
      status: "archived" as const,
    };
    const firstList = vi.fn().mockResolvedValue({ items: [] });
    const secondList = vi.fn().mockResolvedValue({ items: [] });
    await client.query({
      queryFn: firstList,
      queryKey: contactQueryKeys.list(WORKSPACE_ID, firstQuery),
    });
    await client.query({
      queryFn: secondList,
      queryKey: contactQueryKeys.list(WORKSPACE_ID, secondQuery),
    });

    await revalidateServerState(client, {
      mutation: "contactCreate",
      workspaceId: WORKSPACE_ID,
    });

    expect(firstList).toHaveBeenCalledTimes(REFETCHED_CALL_COUNT);
    expect(secondList).toHaveBeenCalledTimes(REFETCHED_CALL_COUNT);
    expect(
      client.getQueryData(contactQueryKeys.list(WORKSPACE_ID, firstQuery)),
    ).toEqual({ items: [] });
    expect(
      client.getQueryData(contactQueryKeys.list(WORKSPACE_ID, secondQuery)),
    ).toEqual({ items: [] });
  });
});

describe("server revalidation failure isolation", () => {
  it("returns refetch failures without throwing and leaves siblings revalidated", async () => {
    const client = createClient();
    const envelopeList = vi
      .fn()
      .mockResolvedValueOnce({ items: [] })
      .mockRejectedValueOnce(new Error("refetch failed"));
    const searchList = vi.fn().mockResolvedValue({ items: [] });
    const envelopeKey = envelopeQueryKeys.list(WORKSPACE_ID, {
      page: 1,
      pageSize: 25,
      sortBy: "updatedAt",
      sortOrder: "desc",
      status: ["all"],
    });
    await client.query({ queryFn: envelopeList, queryKey: envelopeKey });
    await client.query({
      queryFn: searchList,
      queryKey: globalSearchQueryKeys.search(WORKSPACE_ID, {
        q: "contract",
        limit: 5,
      }),
    });

    const result = await revalidateServerState(client, {
      mutation: "envelopeCreate",
      workspaceId: WORKSPACE_ID,
    });

    expect(result.failedResources).toContain(ENVELOPES_RESOURCE);
    expect(result.failedResources).not.toContain(GLOBAL_SEARCH_RESOURCE);
    expect(searchList).toHaveBeenCalledTimes(REFETCHED_CALL_COUNT);
    expect(client.getQueryState(envelopeKey)?.status).toBe("error");
  });
});

describe("server revalidation without cached queries", () => {
  it("does not treat a successful refetch of no cached queries as a failure", async () => {
    const client = createClient();
    const result = await revalidateServerState(client, {
      mutation: "sessionPreferencesUpdate",
      workspaceId: WORKSPACE_ID,
    });
    expect(result.failedResources).toEqual([]);
  });
});
