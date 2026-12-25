import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it } from "vitest";

import type {
  DocumentMetadata,
  ListDocumentsQuery,
} from "@nexsignvault/validation/documents";

import {
  createDocumentTestPort,
  documentFixture,
  renderDocumentTestPage,
} from "@/modules/documents/presentation/document-test-support.js";
import { matchesDocumentSize } from "@/modules/documents/presentation/DocumentSizeFilter.js";

/**
 * Record count crossing the default page boundary.
 *
 * @remarks
 * It proves pagination slices results instead of merely rendering controls.
 *
 */
const DOCUMENT_COUNT = 26;
/**
 * Width of the document identifier's final UUID group.
 *
 * @remarks
 * The generated fixtures remain distinct and schema-shaped.
 *
 */
const UUID_SUFFIX_WIDTH = 12;
/**
 * Width used to keep generated filenames in natural sort order.
 *
 * @remarks
 * Zero padding makes the filename fixtures deterministic.
 *
 */
const FILE_INDEX_WIDTH = 2;
/**
 * Filename expected on the first page under newest-first order.
 *
 * @remarks
 * Its later creation timestamp places it before the oldest record.
 *
 */
const NEWEST_FILE_NAME = "file-25.pdf";
/**
 * Filename expected only after navigating to the second page.
 *
 * @remarks
 * Its earlier creation timestamp sorts after the first page.
 *
 */
const OLDEST_FILE_NAME = "file-00.pdf";
/**
 * First filename on page two when the list is sized to ten results.
 *
 * @remarks
 * Newest-first ordering places twenty-six before this second-page boundary.
 *
 */
const SECOND_PAGE_FILE_NAME = "file-16.pdf";
/**
 * Accessible label for advancing to the next page.
 *
 * @remarks
 * The test translation stub returns localization keys.
 *
 */
const NEXT_PAGE_LABEL = "secondary:documents.nextPage";
/**
 * Accessible label identifying the rows-per-page selector.
 *
 * @remarks
 * Its computed name also contains the currently selected numeric value.
 *
 */
const PAGE_SIZE_LABEL = /secondary:documents\.pageSize/;
/**
 * Page-size option used to check a smaller visible slice.
 *
 * @remarks
 * The pagination control also offers the default and larger list sizes.
 *
 */
const SMALL_PAGE_SIZE_LABEL = "10";
/**
 * Accessible name identifying the size filter among collection selectors.
 *
 * @remarks
 * The sort control is a second combobox in the same toolbar.
 *
 */
const SIZE_FILTER_LABEL = /secondary:documents\.sizeFilter/;
/**
 * Translation key for the largest document-size range.
 *
 * @remarks
 * Selecting it narrows the current result collection to one record.
 *
 */
const LARGE_SIZE_LABEL = "secondary:documents.sizeLarge";
/**
 * Translation key for restoring the unfiltered file-size selection.
 *
 * @remarks
 * The test uses this option to verify a filter change resets pagination.
 *
 */
const ALL_SIZES_LABEL = "secondary:documents.sizeAll";
/**
 * Name of the single large-size fixture.
 *
 * @remarks
 * It distinguishes filtered results from the ordinary PDF records.
 *
 */
const LARGE_DOCUMENT_NAME = "large-file.pdf";
/**
 * Byte count just above the medium-size range.
 *
 * @remarks
 * It belongs only to the large-size filter in the document library.
 *
 */
const LARGE_DOCUMENT_SIZE = 5_242_881;

/**
 * Creates a server-style paginated response from a complete test collection.
 *
 * @remarks
 * It mirrors the mock backend enough to validate page and filter transitions.
 *
 * @param items - Complete document fixtures.
 *
 * @param query - Validated collection query from the presentation.
 *
 * @returns A paginated response with matching totals.
 *
 */
function createPaginationResponse(
  items: readonly DocumentMetadata[],
  query: ListDocumentsQuery,
) {
  const search = query.search?.toLocaleLowerCase() ?? "";
  const filtered = items
    .filter(
      (item) =>
        item.name.toLocaleLowerCase().includes(search) &&
        matchesDocumentSize(item.size, query.sizeRange),
    )
    .sort((left, right) => {
      const isCreatedSort = query.sortBy === "createdAt";
      if (!isCreatedSort) return 0;
      const compared = right.createdAt.localeCompare(left.createdAt);
      const isAscending = query.sortOrder === "asc";
      return isAscending ? -compared : compared;
    });
  const start = (query.page - 1) * query.pageSize;
  return {
    items: filtered.slice(start, start + query.pageSize),
    page: query.page,
    pageSize: query.pageSize,
    totalItems: filtered.length,
    totalPages: Math.ceil(filtered.length / query.pageSize),
  };
}

afterEach(cleanup);

it("requests server pages and reapplies collection filters", async () => {
  const documents = createDocumentTestPort();
  const items: DocumentMetadata[] = Array.from(
    { length: DOCUMENT_COUNT },
    () => documentFixture,
  ).map((document, index) => ({
    ...document,
    id: `015d87c4-c9bc-48e7-bb5b-${String(index).padStart(UUID_SUFFIX_WIDTH, "0")}`,
    name: `file-${String(index).padStart(FILE_INDEX_WIDTH, "0")}.pdf`,
    createdAt: new Date(index).toISOString(),
  }));
  items.push({
    ...documentFixture,
    id: `015d87c4-c9bc-48e7-bb5b-${String(DOCUMENT_COUNT).padStart(UUID_SUFFIX_WIDTH, "0")}`,
    name: LARGE_DOCUMENT_NAME,
    size: LARGE_DOCUMENT_SIZE,
    createdAt: new Date(DOCUMENT_COUNT).toISOString(),
  });
  documents.list.mockImplementation((query) =>
    Promise.resolve(createPaginationResponse(items, query)),
  );
  const user = userEvent.setup();
  renderDocumentTestPage(documents);

  expect(await screen.findByText(NEWEST_FILE_NAME)).toBeTruthy();
  expect(screen.queryByText(OLDEST_FILE_NAME)).toBeNull();
  const nextPage = screen.getByRole("button", { name: NEXT_PAGE_LABEL });
  expect(nextPage).toBeEnabled();
  await user.click(nextPage);

  expect(await screen.findByText(OLDEST_FILE_NAME)).toBeTruthy();
  await user.click(screen.getByRole("combobox", { name: SIZE_FILTER_LABEL }));
  await user.click(screen.getByRole("option", { name: LARGE_SIZE_LABEL }));
  expect(await screen.findByText(LARGE_DOCUMENT_NAME)).toBeTruthy();
  await user.click(screen.getByRole("combobox", { name: SIZE_FILTER_LABEL }));
  await user.click(screen.getByRole("option", { name: ALL_SIZES_LABEL }));

  expect(await screen.findByText(NEWEST_FILE_NAME)).toBeTruthy();
  expect(screen.queryByText(OLDEST_FILE_NAME)).toBeNull();
  await user.click(screen.getByRole("combobox", { name: PAGE_SIZE_LABEL }));
  await user.click(screen.getByRole("option", { name: SMALL_PAGE_SIZE_LABEL }));
  await user.click(screen.getByRole("button", { name: NEXT_PAGE_LABEL }));

  expect(await screen.findByText(SECOND_PAGE_FILE_NAME)).toBeTruthy();
  expect(documents.list).toHaveBeenCalled();
});
