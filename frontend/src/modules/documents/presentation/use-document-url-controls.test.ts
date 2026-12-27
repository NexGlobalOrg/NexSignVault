import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { useDocumentUrlControls } from "@/modules/documents/presentation/use-document-url-controls.js";

/**
 * Non-default page restored after browser history navigation.
 *
 * @remarks The fixture exercises a valid page within contract limits.
 *
 */
const LATER_PAGE = 3;
/**
 * Initial page value used to remove a page query parameter.
 *
 * @remarks
 * The first page is the canonical default absent from shareable URLs.
 *
 */
const FIRST_PAGE = 1;
/**
 * Second non-default page used by history assertions.
 *
 * @remarks
 * It verifies explicit page entries are appended to history.
 *
 */
const NEXT_PAGE = 4;
/**
 * Another non-default page used by replacement assertions.
 *
 * @remarks
 * It verifies automatic page updates replace the current entry.
 *
 */
const FOLLOWING_PAGE = 5;
/**
 * Non-default page size used by history assertions.
 *
 * @remarks
 * Fifty is a supported page size option.
 *
 */
const PAGE_SIZE = 50;
/**
 * Supported size-range filter value.
 *
 * @remarks
 * Shared by setter and expected URL assertions.
 *
 */
const SMALL_SIZE_RANGE = "small";
/**
 * Supported sort order value.
 *
 * @remarks
 * Shared by setter and expected URL assertions.
 *
 */
const NAME_SORT = "name";
/**
 * Default sort order value.
 *
 * @remarks
 * The default sort is omitted from the URL.
 *
 */
const DEFAULT_SORT = "newest";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

it("restores document controls and preserves the rest of the URL", () => {
  const url =
    "/documents?page=3&pageSize=50&sizeRange=small&sort=name&keep=1#top";
  window.history.replaceState(null, "", url);
  const { result } = renderHook(() => useDocumentUrlControls());
  expect(result.current).toMatchObject({
    page: 3,
    pageSize: 50,
    sizeRange: "small",
    sortOrder: "name",
  });
  expect(
    window.location.pathname + window.location.search + window.location.hash,
  ).toBe(url);
  act(() => {
    result.current.setSortOrder("largest");
  });
  expect(window.location.search).toBe(
    "?pageSize=50&sizeRange=small&sort=largest&keep=1",
  );
  expect(window.location.hash).toBe("#top");
  act(() => {
    window.history.replaceState(null, "", url);
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  expect(result.current.sortOrder).toBe("name");
  expect(result.current.page).toBe(LATER_PAGE);
});

it("rejects out-of-contract values without rewriting the URL", () => {
  const url = "/documents?page=1001&pageSize=101&sizeRange=bad&sort=bad";
  window.history.replaceState(null, "", url);
  const { result } = renderHook(() => useDocumentUrlControls());
  expect(result.current).toMatchObject({
    page: 1,
    pageSize: 25,
    sizeRange: "",
    sortOrder: "newest",
  });
  expect(window.location.pathname + window.location.search).toBe(url);
});

it("records page, page-size, range and sort controls in browser history", () => {
  window.history.replaceState(null, "", "/documents?keep=1");
  const { result } = renderHook(() => useDocumentUrlControls());
  const pageSizeQuery = `pageSize=${PAGE_SIZE}`;
  const filteredQuery = `?keep=1&${pageSizeQuery}&sizeRange=${SMALL_SIZE_RANGE}`;
  const sortedQuery = `?keep=1&${pageSizeQuery}&sort=${NAME_SORT}`;
  const sizeOnlyQuery = `?keep=1&${pageSizeQuery}`;

  act(() => {
    result.current.onPageChange(FIRST_PAGE);
  });
  expect(window.location.search).toBe("?keep=1");
  act(() => {
    result.current.onPageChange(NEXT_PAGE);
  });
  expect(window.location.search).toBe(`?keep=1&page=${NEXT_PAGE}`);
  act(() => {
    result.current.setPage(FIRST_PAGE);
  });
  expect(window.location.search).toBe("?keep=1");
  act(() => {
    result.current.setPage(FOLLOWING_PAGE);
  });
  expect(window.location.search).toBe(`?keep=1&page=${FOLLOWING_PAGE}`);
  act(() => {
    result.current.setPageSize(PAGE_SIZE);
  });
  expect(window.location.search).toBe(sizeOnlyQuery);
  act(() => {
    result.current.setSizeRange(SMALL_SIZE_RANGE);
  });
  expect(window.location.search).toBe(filteredQuery);
  act(() => {
    result.current.setSizeRange("");
  });
  expect(window.location.search).toBe(sizeOnlyQuery);
  act(() => {
    result.current.setSortOrder(NAME_SORT);
  });
  expect(window.location.search).toBe(sortedQuery);
  act(() => {
    result.current.setSortOrder(DEFAULT_SORT);
  });
  expect(window.location.search).toBe(sizeOnlyQuery);
});
