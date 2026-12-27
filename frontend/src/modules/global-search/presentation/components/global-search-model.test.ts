import { expect, it, vi } from "vitest";

import type { EnvelopeListItem } from "@nexsignvault/validation/envelopes";

import {
  createGlobalSearchGroups,
  findMatchingPages,
  getGlobalSearchFeedback,
  normalizeSearchText,
  type GlobalSearchFeedbackInput,
  type GlobalSearchPage,
} from "@/modules/global-search/presentation/components/global-search-model.js";

/**
 * Stable identifier for the document page fixture.
 *
 * @remarks
 * Local matches preserve this destination value for the navigation callback.
 *
 */
const documentPageId = "documents";
/**
 * Visible title for the document page fixture.
 *
 * @remarks
 * Exact and prefix matching use this value as localized page content.
 *
 */
const documentPageTitle = "Documents";
/**
 * Navigable document page used in matching and result-group cases.
 *
 * @remarks
 * Its title and search terms exercise distinct relevance levels.
 *
 */
const documentPage: GlobalSearchPage<string> = {
  id: documentPageId,
  title: documentPageTitle,
  description: "Document library and files",
  searchTerms: ["uploaded files"],
  value: documentPageId,
};
/**
 * Navigable signature page used to verify prefix matching.
 *
 * @remarks
 * It remains separate from the document result ordering cases.
 *
 */
const signaturePage: GlobalSearchPage<string> = {
  id: "signatures",
  title: "Signatures",
  description: "Signature requests",
  value: "signatures",
};
/**
 * Navigable pages used to test local search and alias matching.
 *
 * @remarks The catalog includes distinct title, description, and alias terms.
 *
 */
const pages: readonly GlobalSearchPage<string>[] = [
  documentPage,
  signaturePage,
];
/**
 * Persisted envelope returned by the workspace search API.
 *
 * @remarks
 * The group builder preserves this validated item for the detail callback.
 *
 */
const envelopeSearchResult: EnvelopeListItem = {
  createdAt: "2025-01-08T10:00:00.000Z",
  id: "NX-2025-084",
  recipientEmail: "mariana.costa@example.test",
  status: "awaiting_signature",
  title: "Services agreement",
  updatedAt: "2025-01-08T10:48:00.000Z",
};
/**
 * Minimum query length represented by the shared search contract.
 *
 * @remarks
 * Feedback remains idle until user input reaches this boundary.
 *
 */
const minimumSearchLength = 2;
/**
 * Maximum persisted results used in truncation feedback.
 *
 * @remarks
 * The server response reports whether additional matches were omitted.
 *
 */
const maximumSearchResults = 10;
/**
 * Number of nonempty result groups created from page and envelope matches.
 *
 * @remarks
 * The page catalog and envelope fixture each contribute one group.
 *
 */
const populatedGroupCount = 2;
/**
 * Stable identities for each page relevance tier in the search fixture.
 *
 * @remarks
 * Expected ordering compares IDs rather than copying page objects.
 *
 */
const searchPageIds = {
  partial: "partial",
  description: "description",
  alias: "alias",
  prefix: "prefix",
  exact: "exact",
  sameScore: "same-score",
};
/**
 * Locale used to map API status into the search result metadata.
 *
 * @remarks
 * The test verifies groups under the application's supported English locale.
 *
 */
const testLanguage = "en";
/**
 * Stable identifier for the document page fixture.
 *
 * @remarks
 * Local matches preserve this destination value for the navigation callback.
 *
 */
/**
 * Returns translation keys directly for deterministic status assertions.
 *
 * @remarks
 * Returning the requested key makes feedback branch selection observable.
 *
 * @param key - Stable key requested by the search model.
 *
 * @returns The key used as test-visible translated text.
 *
 */
function translate(key: string): string {
  return key;
}

/**
 * Creates a complete feedback state with only relevant values overridden.
 *
 * @param overrides - Query and result values changed by a specific test.
 *
 * @returns A valid global-search feedback input.
 *
 * @remarks
 * Defaults represent a settled query with no server or page matches.
 *
 */
function createFeedbackInput(
  overrides: Partial<GlobalSearchFeedbackInput> = {},
): GlobalSearchFeedbackInput {
  return {
    hasEnvelopeMatches: false,
    hasMinimumLength: true,
    hasMore: false,
    hasPageMatches: false,
    isError: false,
    isFetching: false,
    isQuerySettled: true,
    minimumQueryLength: minimumSearchLength,
    normalizedQuery: "document",
    resultLimit: maximumSearchResults,
    t: translate,
    ...overrides,
  };
}

it("normalizes accents, case, and surrounding whitespace", () => {
  expect(normalizeSearchText("  Ássinaturas  ")).toBe("assinaturas");
});

it("matches exact and prefix page titles", () => {
  expect(
    findMatchingPages(pages, normalizeSearchText(documentPageTitle)).map(
      (page) => page.id,
    ),
  ).toEqual([documentPageId]);

  expect(findMatchingPages(pages, "signature").map((page) => page.id)).toEqual([
    "signatures",
  ]);
});

it("orders title matches ahead of description and alias matches", () => {
  const searchPages: readonly GlobalSearchPage<string>[] = [
    {
      ...documentPage,
      id: searchPageIds.partial,
      title: "Signed documents",
    },
    {
      ...documentPage,
      id: searchPageIds.description,
      title: "Files",
      description: "Browse documents",
    },
    {
      ...documentPage,
      id: searchPageIds.alias,
      title: "Archive",
      description: "Records",
      searchTerms: ["documents archive"],
    },
    {
      ...documentPage,
      id: searchPageIds.prefix,
      title: "Documents home",
    },
    {
      ...documentPage,
      id: searchPageIds.exact,
      title: documentPageTitle,
    },
    {
      ...documentPage,
      id: searchPageIds.sameScore,
      title: "My documents",
    },
  ];

  expect(
    findMatchingPages(searchPages, documentPageId).map((page) => page.id),
  ).toEqual([
    searchPageIds.exact,
    searchPageIds.prefix,
    searchPageIds.partial,
    searchPageIds.sameScore,
    searchPageIds.description,
    searchPageIds.alias,
  ]);
  expect(findMatchingPages(searchPages, "not-present")).toEqual([]);
});

it("omits empty result groups and builds selectable page and envelope groups", () => {
  const t = vi.fn(translate);
  const emptyGroups = createGlobalSearchGroups({
    envelopes: [],
    language: testLanguage,
    timeZone: "UTC",
    pages: [],
    t,
  });
  const populatedGroups = createGlobalSearchGroups({
    envelopes: [envelopeSearchResult],
    language: testLanguage,
    timeZone: "UTC",
    pages: [documentPage],
    t,
  });

  expect(emptyGroups).toEqual([]);
  expect(populatedGroups).toHaveLength(populatedGroupCount);
  expect(populatedGroups[0]).toMatchObject({
    id: "global-search-envelopes",
    items: [
      {
        description: envelopeSearchResult.recipientEmail,
        id: `envelope-${envelopeSearchResult.id}`,
        label: envelopeSearchResult.title,
        value: { envelope: envelopeSearchResult, type: "envelope" },
      },
    ],
  });
  expect(populatedGroups[1]).toMatchObject({
    id: "global-search-pages",
    items: [
      {
        id: `page-${documentPage.id}`,
        label: documentPage.title,
        value: { destination: documentPage.value, type: "page" },
      },
    ],
  });
});

it("shows localized loading precedence while a query is debouncing", () => {
  const t = vi.fn((key: string) => key);

  expect(
    getGlobalSearchFeedback({
      hasEnvelopeMatches: true,
      hasMinimumLength: true,
      hasMore: false,
      hasPageMatches: true,
      isError: true,
      isFetching: true,
      isQuerySettled: false,
      minimumQueryLength: minimumSearchLength,
      normalizedQuery: "contract",
      resultLimit: maximumSearchResults,
      t,
    }),
  ).toEqual({
    status: "loading",
    message: "search:status.loading",
  });
});

it("distinguishes idle, error, and result feedback without losing page matches", () => {
  const idleMessage = getGlobalSearchFeedback(
    createFeedbackInput({ hasMinimumLength: false, normalizedQuery: "" }),
  );
  const shortQueryMessage = getGlobalSearchFeedback(
    createFeedbackInput({ hasMinimumLength: false, normalizedQuery: "d" }),
  );
  const errorWithPages = getGlobalSearchFeedback(
    createFeedbackInput({ hasPageMatches: true, isError: true }),
  );
  const errorWithoutPages = getGlobalSearchFeedback(
    createFeedbackInput({ isError: true }),
  );
  const resultsWithMore = getGlobalSearchFeedback(
    createFeedbackInput({ hasEnvelopeMatches: true, hasMore: true }),
  );
  const resultsWithoutMore = getGlobalSearchFeedback(
    createFeedbackInput({ hasEnvelopeMatches: true }),
  );

  expect(idleMessage).toEqual({
    status: "idle",
    message: "search:status.idle",
  });
  expect(shortQueryMessage.message).toBe("search:status.minimumLength");
  expect(errorWithPages.message).toBe("search:status.errorWithPages");
  expect(errorWithoutPages.message).toBe("search:status.error");
  expect(resultsWithMore).toEqual({
    status: "results",
    message: "search:status.moreResults",
  });
  expect(resultsWithoutMore).toEqual({ status: "results", message: "" });
});

it("distinguishes empty page matches from total empty results", () => {
  const t = vi.fn((key: string) => key);

  expect(
    getGlobalSearchFeedback({
      hasEnvelopeMatches: false,
      hasMinimumLength: true,
      hasMore: false,
      hasPageMatches: true,
      isError: false,
      isFetching: false,
      isQuerySettled: true,
      minimumQueryLength: minimumSearchLength,
      normalizedQuery: "document",
      resultLimit: maximumSearchResults,
      t,
    }).message,
  ).toBe("search:status.noEnvelopeMatches");

  expect(
    getGlobalSearchFeedback({
      hasEnvelopeMatches: false,
      hasMinimumLength: true,
      hasMore: false,
      hasPageMatches: false,
      isError: false,
      isFetching: false,
      isQuerySettled: true,
      minimumQueryLength: 2,
      normalizedQuery: "unknown",
      resultLimit: 10,
      t,
    }).message,
  ).toBe("search:status.empty");
});
