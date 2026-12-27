import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { useEnvelopePaginationState } from "@/modules/envelopes/presentation/hooks/use-envelope-pagination-state.js";

/**
 * A later page used to exercise URL history.
 *
 * @remarks The value is not the default first page.
 *
 */
const LATER_PAGE = 3;

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

it("restores validated collection controls without changing the URL", () => {
  const url =
    "/envelopes?page=3&pageSize=50&sortBy=title&sortOrder=asc&other=1#top";
  window.history.replaceState(null, "", url);
  const { result } = renderHook(() => useEnvelopePaginationState());
  expect(result.current).toMatchObject({
    page: 3,
    pageSize: 50,
    sortBy: "title",
    sortOrder: "asc",
  });
  expect(
    window.location.pathname + window.location.search + window.location.hash,
  ).toBe(url);
});

it("falls back safely for malformed parameters without rewriting them", () => {
  const url = "/envelopes?page=-1&pageSize=999&sortBy=bad&sortOrder=bad#top";
  window.history.replaceState(null, "", url);
  const { result } = renderHook(() => useEnvelopePaginationState());
  expect(result.current).toMatchObject({
    page: 1,
    pageSize: 25,
    sortBy: "updatedAt",
    sortOrder: "desc",
  });
  expect(
    window.location.pathname + window.location.search + window.location.hash,
  ).toBe(url);
});

it("includes a valid custom page size in the selectable options", () => {
  const customPageSize = 42;
  window.history.replaceState(
    null,
    "",
    `/envelopes?pageSize=${customPageSize}`,
  );
  const { result } = renderHook(() => useEnvelopePaginationState());
  expect(result.current.pageSize).toBe(customPageSize);
  expect(result.current.pageSizeOptions).toContain(customPageSize);
});

it("preserves unrelated URL state and restores controls on history changes", () => {
  window.history.replaceState(null, "", "/envelopes?keep=yes#top");
  const { result } = renderHook(() => useEnvelopePaginationState());
  act(() => {
    result.current.onPageChange(LATER_PAGE);
  });
  expect(window.location.search).toBe("?keep=yes&page=3");
  act(() => {
    result.current.onSortChange("title", "asc");
  });
  expect(window.location.hash).toBe("#top");
  expect(result.current).toMatchObject({
    page: 1,
    sortBy: "title",
    sortOrder: "asc",
  });
  act(() => {
    window.history.replaceState(null, "", "/envelopes?keep=yes&page=3#top");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  expect(result.current).toMatchObject({
    page: 3,
    sortBy: "updatedAt",
    sortOrder: "desc",
  });
});
