import { QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import type { DocumentMetadata } from "@nexsignvault/validation/documents";

import {
  createDocumentTestPort,
  documentFixture,
  renderDocumentTestPage,
} from "@/modules/documents/presentation/document-test-support.js";
import { matchesDocumentSize } from "@/modules/documents/presentation/DocumentSizeFilter.js";
import { DocumentsPage } from "@/modules/documents/presentation/DocumentsPage.js";

/**
 * Boundary separating the small and medium ranges in bytes.
 *
 * @remarks
 * A byte immediately above it belongs to the medium range.
 *
 */
const SMALL_LIMIT = 1_048_576;

/**
 * Boundary separating the medium and large ranges in bytes.
 *
 * @remarks
 * A byte immediately above it belongs to the large range.
 *
 */
const MEDIUM_LIMIT = 5_242_880;

/**
 * Translation key identifying the largest size range.
 *
 * @remarks
 * The isolated translation hook returns keys as accessible option labels.
 *
 */
const LARGE_LABEL = "secondary:documents.sizeLarge";

/**
 * Accessible label identifying the size range select among toolbar controls.
 *
 * @remarks
 * The collection toolbar exposes a separate select for sorting.
 *
 */
const SIZE_FILTER_LABEL = /secondary:documents\.sizeFilter/;

/**
 * Translation key shown when search and filter have no matching documents.
 *
 * @remarks
 * Both filter interaction scenarios exercise this empty state.
 *
 */
const NO_MATCHES = "secondary:documents.noMatches";

/**
 * Accessible label of the pending document collection region.
 *
 * @remarks
 * The isolated translation hook returns the key without localization.
 *
 */
const DOCUMENT_LOADING_LABEL = "secondary:documents.loading";

/**
 * List requests after the initial fetch and one invalidation.
 *
 * @remarks
 * The second request remains pending while the cached row is checked.
 *
 */
const REFRESHED_LIST_CALLS = 2;

/**
 * Identifier for the second document in collection fixtures.
 *
 * @remarks
 * It keeps React row identities distinct from the shared document fixture.
 *
 */
const SECOND_DOCUMENT_ID = "cbd365ef-a0a5-4db4-b09d-b1866f28e4b7";

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    language: "en",
    t: (key: string) => key,
    translateErrorCode: (code: string) => code,
  }),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/**
 * Builds a paginated mock response for server-side size and search queries.
 *
 * @remarks
 * The helper keeps collection interactions focused on presentation state.
 *
 * @param documents - Isolated document port mock.
 *
 * @param allItems - Complete fixture collection supplied by the test.
 *
 * @returns The mock response behavior is registered on the port.
 *
 */
function mockServerCollection(
  documents: ReturnType<typeof createDocumentTestPort>,
  allItems: readonly DocumentMetadata[],
) {
  documents.list.mockImplementation((query) => {
    const search = query.search?.toLocaleLowerCase() ?? "";
    const filtered = allItems.filter(
      (item) =>
        item.name.toLocaleLowerCase().includes(search) &&
        matchesDocumentSize(item.size, query.sizeRange),
    );
    const start = (query.page - 1) * query.pageSize;
    return Promise.resolve({
      items: filtered.slice(start, start + query.pageSize),
      page: query.page,
      pageSize: query.pageSize,
      totalItems: filtered.length,
      totalPages: Math.ceil(filtered.length / query.pageSize),
    });
  });
}

it("includes exact size boundaries in the lower adjacent range", () => {
  expect(matchesDocumentSize(SMALL_LIMIT, "small")).toBe(true);
  expect(matchesDocumentSize(SMALL_LIMIT + 1, "small")).toBe(false);
  expect(matchesDocumentSize(SMALL_LIMIT, "medium")).toBe(false);
  expect(matchesDocumentSize(SMALL_LIMIT + 1, "medium")).toBe(true);
  expect(matchesDocumentSize(MEDIUM_LIMIT, "medium")).toBe(true);
  expect(matchesDocumentSize(MEDIUM_LIMIT + 1, "medium")).toBe(false);
  expect(matchesDocumentSize(MEDIUM_LIMIT, "large")).toBe(false);
  expect(matchesDocumentSize(MEDIUM_LIMIT + 1, "large")).toBe(true);
  expect(matchesDocumentSize(MEDIUM_LIMIT + 1, "")).toBe(true);
});

it("keeps the document header and collection inside the shared page container", async () => {
  const documents = createDocumentTestPort();
  mockServerCollection(documents, [documentFixture]);
  renderDocumentTestPage(documents);
  const heading = screen.getByRole("heading", {
    name: "secondary:documents.title",
  });
  const page = heading.closest(".page-content");
  expect(page).not.toBeNull();
  expect(page?.contains(await screen.findByText(documentFixture.name))).toBe(
    true,
  );
});

it("shows a noninteractive list skeleton until the initial results arrive", async () => {
  const documents = createDocumentTestPort();
  mockServerCollection(documents, [documentFixture]);
  renderDocumentTestPage(documents);
  const loadingRegion = screen.getByRole("region", {
    name: DOCUMENT_LOADING_LABEL,
  });
  expect(loadingRegion).toHaveAttribute("aria-busy", "true");
  expect(loadingRegion.querySelector("button, a, input")).toBeNull();
  expect(await screen.findByText(documentFixture.name)).toBeInTheDocument();
  expect(
    screen.queryByRole("region", { name: DOCUMENT_LOADING_LABEL }),
  ).not.toBeInTheDocument();
});

it("keeps loaded documents visible during a background refresh", async () => {
  const documents = createDocumentTestPort();
  mockServerCollection(documents, [documentFixture]);
  const view = renderDocumentTestPage(documents);
  expect(await screen.findByText(documentFixture.name)).toBeInTheDocument();
  documents.list.mockImplementation(() => new Promise(() => undefined));
  act(() => {
    void view.client.invalidateQueries();
  });
  await waitFor(() => {
    expect(documents.list).toHaveBeenCalledTimes(REFRESHED_LIST_CALLS);
  });
  expect(screen.getByText(documentFixture.name)).toBeInTheDocument();
  expect(
    screen.queryByRole("region", { name: DOCUMENT_LOADING_LABEL }),
  ).not.toBeInTheDocument();
});

it("combines the size range with search and clears it on workspace change", async () => {
  const documents = createDocumentTestPort();
  const small = { ...documentFixture, name: "small.pdf", size: 100 };
  const large = {
    ...documentFixture,
    id: SECOND_DOCUMENT_ID,
    name: "large.pdf",
    size: MEDIUM_LIMIT + 1,
  };
  mockServerCollection(documents, [small, large]);
  const view = renderDocumentTestPage(documents, "small");
  const user = userEvent.setup();
  expect(await screen.findByText(small.name)).toBeTruthy();
  await user.click(
    screen.getByRole("combobox", {
      name: SIZE_FILTER_LABEL,
    }),
  );
  await user.click(screen.getByRole("option", { name: LARGE_LABEL }));
  expect(screen.getByText(NO_MATCHES)).toBeTruthy();
  expect(screen.queryByText(small.name)).toBeNull();
  view.rerender(
    <QueryClientProvider client={view.client}>
      <DocumentsPage
        documents={documents}
        onSearch={view.onSearch}
        search="small"
        workspaceId="workspace-b"
      />
    </QueryClientProvider>,
  );
  expect(await screen.findByText(small.name)).toBeTruthy();
  expect(screen.queryByText(large.name)).toBeNull();
});

it("clears a selected size range without changing the search", async () => {
  const documents = createDocumentTestPort();
  mockServerCollection(documents, [documentFixture]);
  const user = userEvent.setup();
  renderDocumentTestPage(documents, "agreement");
  expect(await screen.findByText(documentFixture.name)).toBeTruthy();
  await user.click(
    screen.getByRole("combobox", {
      name: SIZE_FILTER_LABEL,
    }),
  );
  await user.click(screen.getByRole("option", { name: LARGE_LABEL }));
  expect(screen.getByText(NO_MATCHES)).toBeTruthy();
  await user.click(
    screen.getByRole("combobox", {
      name: SIZE_FILTER_LABEL,
    }),
  );
  await user.click(
    screen.getByRole("option", { name: "secondary:documents.sizeAll" }),
  );
  expect(screen.getByText(documentFixture.name)).toBeTruthy();
});

it("shows only documents in the selected range", async () => {
  const documents = createDocumentTestPort();
  const medium = {
    ...documentFixture,
    id: SECOND_DOCUMENT_ID,
    name: "medium.pdf",
    size: SMALL_LIMIT + 1,
  };
  mockServerCollection(documents, [documentFixture, medium]);
  const user = userEvent.setup();
  renderDocumentTestPage(documents);
  expect(await screen.findByText(medium.name)).toBeTruthy();
  await user.click(
    screen.getByRole("combobox", {
      name: SIZE_FILTER_LABEL,
    }),
  );
  await user.click(
    screen.getByRole("option", { name: "secondary:documents.sizeMedium" }),
  );
  expect(screen.getByText(medium.name)).toBeTruthy();
  expect(screen.queryByText(documentFixture.name)).toBeNull();
});
