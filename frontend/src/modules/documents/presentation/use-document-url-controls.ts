import { useEffect } from "react";

import { listDocumentsQuerySchema } from "@nexsignvault/validation/documents";

import { defaultDocumentPageSize } from "@/modules/documents/presentation/DocumentPagination.js";
import type { DocumentSizeRange } from "@/modules/documents/presentation/DocumentSizeFilter.js";
import type { DocumentSortOrder } from "@/modules/documents/presentation/DocumentSort.js";
import {
  updateBrowserQuery,
  useBrowserLocation,
} from "@/shared/navigation/browser-location.js";

/**
 * Presentation sort values accepted in shareable document links.
 *
 * @remarks Each maps to a supported server sort in the page composition.
 *
 */
const SORT_VALUES: readonly DocumentSortOrder[] = [
  "newest",
  "oldest",
  "name",
  "largest",
  "smallest",
];

/**
 * Reads validated document pagination from the current URL.
 *
 * @remarks Invalid values use the same defaults as the collection contract.
 *
 * @returns One-based page and page size.
 *
 */
function readPagination() {
  const parameters = new URLSearchParams(window.location.search);
  const page = listDocumentsQuerySchema.shape.page.safeParse(
    parameters.get("page") ?? undefined,
  );
  const size = listDocumentsQuerySchema.shape.pageSize.safeParse(
    parameters.get("pageSize") ?? undefined,
  );
  const isValidPage = page.success;
  const isValidSize = size.success;
  return {
    page: isValidPage ? page.data : 1,
    pageSize: isValidSize ? size.data : defaultDocumentPageSize,
  };
}

/**
 * Reads supported document list filters from the current URL.
 *
 * @remarks Unknown values fall back without modifying the requested URL.
 *
 * @returns Validated size and sort selections.
 *
 */
function readFilters() {
  const parameters = new URLSearchParams(window.location.search);
  const size = listDocumentsQuerySchema.shape.sizeRange.safeParse(
    parameters.get("sizeRange") ?? undefined,
  );
  const requestedSort = parameters.get("sort");
  const isValidSize = size.success;
  return {
    sizeRange: isValidSize ? size.data : "",
    sortOrder: SORT_VALUES.find((value) => value === requestedSort) ?? "newest",
  };
}

/**
 * Creates document control actions that preserve unrelated URL state.
 *
 * @remarks User selections append history; automatic resets replace it.
 *
 * @returns Pagination, size-filter and sort callbacks.
 *
 */
function createActions() {
  /**
   * Resets the page without adding a separate history entry.
   *
   * @remarks Used after search changes and automatic corrections.
   *
   * @param page - Requested one-based page.
   *
   * @returns Nothing; replaces the current entry.
   *
   */
  function setPage(page: number): void {
    const isFirstPage = page === 1;
    updateBrowserQuery({ page: isFirstPage ? null : String(page) }, true);
  }

  /**
   * Requests a page through browser history.
   *
   * @remarks Browser back and forward restore prior pages.
   *
   * @param page - Requested one-based page.
   *
   * @returns Nothing; appends the changed entry.
   *
   */
  function onPageChange(page: number): void {
    const isFirstPage = page === 1;
    updateBrowserQuery({ page: isFirstPage ? null : String(page) }, false);
  }

  /**
   * Changes page size and restarts the collection.
   *
   * @remarks Both changes are recorded in one entry.
   *
   * @param pageSize - Requested document count per page.
   *
   * @returns Nothing; updates the query.
   *
   */
  function setPageSize(pageSize: number): void {
    updateBrowserQuery({ page: null, pageSize: String(pageSize) }, false);
  }

  /**
   * Changes the selected document size range.
   *
   * @remarks An empty range removes the filter.
   *
   * @param value - Supported size range.
   *
   * @returns Nothing; resets pagination and updates history.
   *
   */
  function setSizeRange(value: DocumentSizeRange): void {
    const isUnfiltered = value === "";
    updateBrowserQuery(
      { page: null, sizeRange: isUnfiltered ? null : value },
      false,
    );
  }

  /**
   * Changes the selected document sort order.
   *
   * @remarks The default ordering is omitted from the query.
   *
   * @param value - Supported presentation ordering.
   *
   * @returns Nothing; resets pagination and updates history.
   *
   */
  function setSortOrder(value: DocumentSortOrder): void {
    const isDefault = value === "newest";
    updateBrowserQuery({ page: null, sort: isDefault ? null : value }, false);
  }
  return { onPageChange, setPage, setPageSize, setSizeRange, setSortOrder };
}

/**
 * Observes shareable document controls in browser history.
 *
 * @remarks Search terms remain transient because they may be sensitive.
 *
 * @returns Validated controls and their history-aware callbacks.
 *
 */
export function useDocumentUrlControls() {
  useBrowserLocation();
  return { ...readPagination(), ...readFilters(), ...createActions() };
}

/**
 * Reconciles a server-clamped page with the active document controls.
 *
 * @remarks The correction replaces history and applies only to validated data.
 *
 * @param serverPage - Page returned for the current collection query.
 *
 * @param requestedPage - Page currently requested by the client.
 *
 * @param setPage - Updates the selected page without an extra history entry.
 *
 * @returns Nothing; synchronizes the page when the server corrected it.
 *
 */
export function useSyncDocumentPage(
  serverPage: number | undefined,
  requestedPage: number,
  setPage: (page: number) => void,
): void {
  const shouldSync = serverPage !== undefined && serverPage !== requestedPage;
  useEffect(() => {
    if (shouldSync) setPage(serverPage);
  }, [requestedPage, serverPage, setPage, shouldSync]);
}
